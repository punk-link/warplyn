import { randomUUID } from "node:crypto";
import { assistantConversationLimits } from "../../agent/assistant-conversation-limits.js";

import { prepareAssistantAlternatives } from "./prepare-assistant-alternatives.js";
import { unwrapApplicationResult } from "../../../errors/unwrap-application-result.js";
import { authorizeAssistantAction, validateArtifactCapability } from "./assistant-action-authorization.js";
import { ASSISTANT_AGENT_EVENT } from "../../agent/events/assistant-agent-events.js";
import { MODEL_EXECUTION_ERROR } from "../../../model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../model-execution/errors/model-execution-error.js";
import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";
import {
    EDITORIAL_CAPABILITY, isValidatedEditorialCapabilityCall, type EditorialCapabilityCatalog,
} from "../catalog/editorial-capability-catalog.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";
import type { ActionCapability } from "../definitions/action-capability.js";
import type { CompletionEvent } from "../../completion/completion-event.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { AssistantStore } from "../../ports/assistant-store.js";
import type { AssistantAgentResolver } from "../../agent/ports/assistant-agent-resolver.js";
import type { ConversationHistory } from "../../requests/conversation-history.js";
import type { SkillCatalog, AuthorSkillManagement } from "../../../skills/contracts/index.js";
import { captureArtifactProgress } from "./assistant-artifact-progress.js";
import { getExactCharacterReplacement } from "./assistant-character-replacement.js";
import { createAssistantStreamContext } from "./assistant-stream-context.js";
import { addAssistantAuthorGuidance, readAssistantCapability } from "./read-assistant-capability.js";
import { authorizeAssistantCapability, validateAssistantCapabilityScope } from "./authorize-assistant-capability.js";


export interface AssistantCapabilityExecutorDependencies {
    assistant: Pick<AssistantStore, "setExecution" | "resolveRequest">;
    engines: Pick<AssistantAgentResolver, "resolveAssistantActionIntentVerifier">;
    capabilities?: Pick<EditorialCapabilityCatalog, "getDefinitions" | "discover" | "read" | "executeAction" | "stream" | "generateAlternatives">;
    authorSkills?: AuthorSkillManagement;
    skills: SkillCatalog;
    conversationHistory: (articleId: string, limit?: number) => ConversationHistory;
}


export class AssistantCapabilityExecutor {
    constructor(private readonly dependencies: AssistantCapabilityExecutorDependencies) { }


    async execute(
        request: PreparedAssistantRequest,
        excerpt: string,
        authorContext: string,
        definition: EditorialCapabilityDefinition,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal,
        primary: () => CompletionEvent | undefined,
        setPrimary: (event: CompletionEvent) => void,
        onProgress: (event: AssistantAgentEvent) => void
    ): Promise<unknown> {
        signal.throwIfAborted();
        if (!isValidatedEditorialCapabilityCall(definition.id, input))
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        validateAssistantCapabilityScope(request, definition);
        if (definition.execution !== "action")
            await authorizeAssistantCapability(
                this.dependencies.engines.resolveAssistantActionIntentVerifier?.(),
                request,
                definition.id,
                input,
                signal,
                this.dependencies.conversationHistory(request.articleId, assistantConversationLimits.maxHistoryMessages),
            );

        request.execution.capabilityActivities.push({ id: definition.activity, status: "started" });
        onProgress({ type: ASSISTANT_AGENT_EVENT.TOOL_STATUS, tool: definition.id, status: "started" });
        this.dependencies.assistant.setExecution(request.requestId, definition.id);

        let result: unknown;
        if (definition.execution === "read")
            result = this.executeReadCapability(request, definition, input);
        else if (definition.execution === "action")
            result = await this.stageAction(request, definition, input, signal);
        else
            result = await this.streamArtifactCapability(request, excerpt, authorContext, definition, input, signal, primary, setPrimary, onProgress);

        onProgress({ type: ASSISTANT_AGENT_EVENT.TOOL_STATUS, tool: definition.id, status: "completed" });

        return result;
    }


    private executeReadCapability(
        request: PreparedAssistantRequest,
        definition: EditorialCapabilityDefinition,
        input: Readonly<Record<string, string>>
    ): unknown {
        const result = readAssistantCapability(this.dependencies.capabilities!, request, definition, input);
        this.completeCapability(request, definition);
        return addAssistantAuthorGuidance(request, definition, result);
    }


    private async stageAction(
        request: PreparedAssistantRequest,
        definition: EditorialCapabilityDefinition,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal
    ): Promise<{ status: "staged" }> {
        const action = definition.id as ActionCapability;
        const history = this.dependencies.conversationHistory(request.articleId, assistantConversationLimits.maxHistoryMessages);
        unwrapApplicationResult(await authorizeAssistantAction(this.dependencies.engines, request, action, input, signal, history));
        request.execution.authorizedActions = [...request.execution.authorizedActions, action];
        request.execution.pendingActions.push({ capability: action, input });
        this.completeCapability(request, definition);

        return { status: "staged" };
    }


    private async streamArtifactCapability(
        request: PreparedAssistantRequest,
        excerpt: string,
        authorContext: string,
        definition: EditorialCapabilityDefinition,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal,
        primary: () => CompletionEvent | undefined,
        setPrimary: (event: CompletionEvent) => void,
        onProgress: (event: AssistantAgentEvent) => void
    ): Promise<{ status: "prepared" }> {
        unwrapApplicationResult(validateArtifactCapability(request, definition, input));

        if (definition.id === EDITORIAL_CAPABILITY.GENERATE_ALTERNATIVES) {
            const event = await prepareAssistantAlternatives(this.dependencies.capabilities!, request, input.type, signal);
            request.execution.completedCapability = definition.id;
            setPrimary(event);
            this.completeCapability(request, definition);

            return { status: "prepared" };
        }

        const exactReplacement = definition.id === EDITORIAL_CAPABILITY.GENERATE_PROPOSAL ? getExactCharacterReplacement(request, excerpt) : undefined;
        if (exactReplacement) {
            request.execution.completedCapability = definition.id;
            setPrimary({ type: ASSISTANT_AGENT_EVENT.COMPLETED, responseId: randomUUID(), text: exactReplacement });
            this.completeCapability(request, definition);

            return { status: "prepared" };
        }

        const context = createAssistantStreamContext(request, excerpt, authorContext, definition, input);

        return this.streamGeneratedArtifact(context, request, definition, signal, primary, setPrimary, onProgress);
    }


    private async streamGeneratedArtifact(
        context: ReturnType<typeof createAssistantStreamContext>,
        request: PreparedAssistantRequest,
        definition: EditorialCapabilityDefinition,
        signal: AbortSignal,
        primary: () => CompletionEvent | undefined,
        setPrimary: (event: CompletionEvent) => void,
        onProgress: (event: AssistantAgentEvent) => void,
    ): Promise<{ status: "prepared" }> {
        const stream = this.dependencies.capabilities!.stream(context, signal, true);
        for await (const event of stream) {
            signal.throwIfAborted();
            if (event.type !== ASSISTANT_AGENT_EVENT.COMPLETED) {
                captureArtifactProgress(request, definition, event, onProgress);
                continue;
            }

            if (primary())
                throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

            this.recordCompletedArtifact(request, definition, event);
            setPrimary(event);
        }

        signal.throwIfAborted();
        if (!primary())
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM);

        this.completeCapability(request, definition);

        return { status: "prepared" };
    }


    private recordCompletedArtifact(request: PreparedAssistantRequest, definition: EditorialCapabilityDefinition, event: CompletionEvent): void {
        if (definition.id === EDITORIAL_CAPABILITY.FACT_CHECK && event.factCheck)
            request.execution.partialFactCheck = event.factCheck;

        request.execution.completedCapability = definition.id;
    }


    private completeCapability(request: PreparedAssistantRequest, definition: EditorialCapabilityDefinition): void {
        request.execution.capabilityActivities.push({ id: definition.activity, status: "completed" });
        this.dependencies.assistant.setExecution(request.requestId, definition.id, "completed");
    }
}
