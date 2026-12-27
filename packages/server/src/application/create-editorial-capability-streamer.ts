import type { CapabilityEvent } from "./capabilities/contracts/capability-event.js";
import type { EditorialEngineEvent } from "./editorial/engine/events/editorial-engine-event.js";
import type { EditorialService } from "./editorial/services/editorial-service.js";
import type { EditorialServiceRequest } from "./editorial/requests/editorial-service-request.js";


export function createEditorialCapabilityStreamer(editorial: Pick<EditorialService, "stream" | "streamStaged">) {
    return {
        stream: (request: EditorialServiceRequest, signal: AbortSignal) => mapEvents(editorial.stream(request, signal)),
        streamStaged: (request: EditorialServiceRequest, signal: AbortSignal) => mapEvents(editorial.streamStaged(request, signal)),
    };
}


async function* mapEvents(events: AsyncIterable<EditorialEngineEvent>): AsyncIterable<CapabilityEvent> {
    for await (const event of events) {
        switch (event.type) {
            case "text_delta":
                yield {
                    type: "text_delta",
                    delta: event.delta
                };
                break;
            case "tool_status":
                yield {
                    type: "tool_status",
                    tool: event.tool,
                    status: event.status,
                    claims: event.claims
                };
                break;
            case "fact_check_progress":
                yield {
                    type: "fact_check_progress",
                    factCheck: event.factCheck
                };
                break;
            case "completed":
                yield {
                    type: "completed",
                    responseId: event.responseId,
                    text: event.text,
                    continuationToken: event.continuationToken,
                    alternatives: event.alternatives,
                    styleReview: event.styleReview,
                    factCheck: event.factCheck,
                    translation: event.translation,
                    editorialArtifactId: event.editorialArtifactId,
                };
                break;
        }
    }
}
