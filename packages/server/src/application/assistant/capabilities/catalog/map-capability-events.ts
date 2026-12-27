import type { CapabilityEvent } from "../../../capabilities/contracts/capability-event.js";
import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";


export async function* mapCapabilityEvents(events: AsyncIterable<CapabilityEvent>): AsyncIterable<AssistantAgentEvent> {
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
