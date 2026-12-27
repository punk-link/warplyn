import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";
import { ASSISTANT_AGENT_EVENT } from "../../agent/events/assistant-agent-events.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import { EDITORIAL_CAPABILITY } from "../definitions/editorial-capability-id.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";


export function captureArtifactProgress(
    request: PreparedAssistantRequest,
    definition: EditorialCapabilityDefinition,
    event: Exclude<AssistantAgentEvent,
        { type: typeof ASSISTANT_AGENT_EVENT.COMPLETED }>,
    onProgress: (event: AssistantAgentEvent) => void
): void {
    if (definition.id !== EDITORIAL_CAPABILITY.FACT_CHECK)
        return;

    if (event.type === ASSISTANT_AGENT_EVENT.FACT_CHECK_PROGRESS)
        request.execution.partialFactCheck = event.factCheck;
    else if (event.type === ASSISTANT_AGENT_EVENT.TOOL_STATUS && event.claims)
        onProgress(event);
}
