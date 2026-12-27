import assert from "node:assert/strict";
import test from "node:test";
import { createEditorialCapabilityStreamer } from "../../src/application/create-editorial-capability-streamer.js";
import type { EditorialEngineEvent } from "../../src/application/editorial/engine/events/editorial-engine-event.js";
import type { EditorialServiceRequest } from "../../src/application/editorial/requests/editorial-service-request.js";
import { mapCapabilityEvents } from "../../src/application/assistant/capabilities/catalog/map-capability-events.js";

test(
    "capability composition maps progress and terminal artifacts without leaking adapter fields",
    async () => {
        const events: (Exclude<EditorialEngineEvent, { type: "fact_check_progress" }> & { adapterPrivate: string })[] = [
            { type: "text_delta", delta: "Synthetic", adapterPrivate: "hidden" },
            { type: "tool_status", tool: "research", status: "started", adapterPrivate: "hidden" },
            {
                type: "completed",
                responseId: "local-completion",
                text: "Synthetic",
                editorialArtifactId: "artifact",
                continuationToken: "scoped-token",
                adapterPrivate: "hidden"
            },
        ];
        const calls: string[] = [];
        const source = async function* () {
            yield* events;
        };
        const port = createEditorialCapabilityStreamer(
            {
                stream: () => {
                    calls.push("stream");
                    return source();
                },
                streamStaged: () => {
                    calls.push("staged");
                    return source();
                },
            }
        );
        const request = {} as EditorialServiceRequest;
        for (const stream of [port.stream(request, new AbortController().signal), port.streamStaged(request, new AbortController().signal)]) {
            const mapped = [];
            for await (const event of mapCapabilityEvents(stream))
                mapped.push(event);

            assert.deepEqual(mapped.map((event) => event.type), ["text_delta", "tool_status", "completed"]);
            assert.equal(JSON.stringify(mapped).includes("adapterPrivate"), false);
            assert.equal(mapped[2].type === "completed" && mapped[2].editorialArtifactId, "artifact");
            assert.equal(mapped[2].type === "completed" && mapped[2].continuationToken, "scoped-token");
        }

        assert.deepEqual(calls, ["stream", "staged"]);
    }
);

test(
    "capability mappings propagate cancellation and never synthesize completion",
    async () => {
        const cancellation = new AbortController();
        const source = async function* (): AsyncIterable<Exclude<EditorialEngineEvent, { type: "fact_check_progress" }>> {
            yield { type: "text_delta", delta: "Partial" };
            cancellation.abort();
            cancellation.signal.throwIfAborted();
        };
        const port = createEditorialCapabilityStreamer({ stream: source, streamStaged: source });
        const mapped = mapCapabilityEvents(port.stream({} as EditorialServiceRequest, cancellation.signal))[Symbol.asyncIterator]();
        assert.equal((await mapped.next()).value?.type, "text_delta");
        await assert.rejects(mapped.next(), { name: "AbortError" });
    }
);
