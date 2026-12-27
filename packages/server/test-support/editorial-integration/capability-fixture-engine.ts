import assert from "node:assert/strict";
import { EDITORIAL_OPERATION } from "@skladno/shared";
import type { AssistantAgentRequest } from "../../src/application/assistant/agent/requests/assistant-agent-request.js";
import type { EditorialEngineEvent } from "../../src/application/editorial/engine/events/editorial-engine-event.js";
import { EDITORIAL_ENGINE_EVENT } from "../../src/application/editorial/engine/events/editorial-engine-events.js";
import { FixtureEngine } from "./fixture-engine.js";


export class CapabilityFixtureEngine extends FixtureEngine {
    constructor(
        events: EditorialEngineEvent[],
        private readonly capability = "generate_proposal",
        private readonly input?: Readonly<Record<string, string>>,
        private readonly requiredActiveCapability?: string
    ) {
        super(events);
    }


    async *streamAssistant(request: AssistantAgentRequest): AsyncIterable<EditorialEngineEvent> {
        if (this.requiredActiveCapability)
            assert.ok(request.initialActiveCapabilities?.includes(this.requiredActiveCapability));

        const selected = request.tools.find((tool) => tool.capability === this.capability);
        assert.ok(selected);
        await selected.execute(
            this.input ?? (this.capability === "generate_proposal" ? { operation: EDITORIAL_OPERATION.FLOW_REVISION } : {}),
            new AbortController().signal
        );
        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "assistant-tool-loop", text: "Proposal prepared." };
    }
}
