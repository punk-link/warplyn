import { ASSISTANT_EVENT, type AssistantEvent } from "@skladno/shared";

import { persistAssistantCompletion } from "../completion/persist-assistant-completion.js";
import { AssistantCapabilityLoop } from "../capabilities/execution/assistant-capability-loop.js";
import { AssistantCompletionService, getEditCandidate, getResponseKind } from "../completion/services/assistant-completion-service.js";
import { authorizeCompletedEdit } from "../completion/authorize-completed-edit.js";
import { unwrapApplicationResult } from "../../errors/unwrap-application-result.js";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import { ASSISTANT_AGENT_EVENT } from "../agent/events/assistant-agent-events.js";
import type { AssistantAgentEvent } from "../agent/events/assistant-agent-event.js";
import { selectCompletedFactCheck } from "../requests/preparation/assistant-selected-fact-check.js";
import { createEditorialActivityEvent } from "../requests/preparation/assistant-initial-events.js";
import { AssistantClaimSelector } from "../requests/preparation/assistant-claim-selector.js";


export class AssistantCompletionEventStreamer {
    constructor(
        private readonly capabilityLoop: AssistantCapabilityLoop,
        private readonly completion: AssistantCompletionService,
        private readonly claimSelection: AssistantClaimSelector,
    ) { }


    async *stream(request: PreparedAssistantRequest, event: AssistantAgentEvent, signal: AbortSignal): AsyncIterable<AssistantEvent> {
        switch (event.type) {
            case ASSISTANT_AGENT_EVENT.TEXT_DELTA:
                yield {
                    type: ASSISTANT_EVENT.TEXT_DELTA,
                    requestId: request.requestId,
                    delta: event.delta
                };
                return;
            case ASSISTANT_AGENT_EVENT.TOOL_STATUS:
                if (event.claims)
                    this.claimSelection.updateClaims(request.requestId, event.claims);

                yield {
                    type: ASSISTANT_EVENT.TOOL_STATUS,
                    requestId: request.requestId,
                    tool: event.tool,
                    status: event.status,
                    ...(event.claims ? { claims: event.claims } : {})
                };
                return;
            case ASSISTANT_AGENT_EVENT.COMPLETED:
                yield* this.complete(request, event, signal);
                return;
            default:
                return;
        }
    }


    private async *complete(
        request: PreparedAssistantRequest,
        event: Extract<AssistantAgentEvent,
            { type: "completed" }>,
        signal: AbortSignal
    ): AsyncIterable<AssistantEvent> {
        signal.throwIfAborted();

        unwrapApplicationResult(await authorizeCompletedEdit(request, event, signal, this.capabilityLoop, this.completion.policy));
        signal.throwIfAborted();

        const kind = request.directEditAuthorized && getEditCandidate(request, event, this.completion.policy)
            ? "edit_applied" : getResponseKind(request.execution.completedCapability);
        for (const activity of request.execution.capabilityActivities)
            yield { type: ASSISTANT_EVENT.CAPABILITY_ACTIVITY, requestId: request.requestId, activity };

        this.claimSelection.finish(request.requestId);
        const selectedEvent = selectCompletedFactCheck(event, request.execution.skipFactCheckClaim);

        if (!request.execution.usesCapabilityLoop && request.execution.operation)
            yield createEditorialActivityEvent(request.requestId, request.execution.operation, "completed");

        yield { type: ASSISTANT_EVENT.STAGED_COMPLETION, requestId: request.requestId, completion: { responseKind: kind } };
        signal.throwIfAborted();
        const createdSkill = this.capabilityLoop.commitPendingSkill(request);
        const completion = persistAssistantCompletion(this.completion, this.capabilityLoop, request, selectedEvent, createdSkill);

        if (createdSkill)
            this.capabilityLoop.finishPendingSkillBestEffort(request.requestId);

        yield { type: ASSISTANT_EVENT.COMPLETED, requestId: request.requestId, ...completion };
    }
}
