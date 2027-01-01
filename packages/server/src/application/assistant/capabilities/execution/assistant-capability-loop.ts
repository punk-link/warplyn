import { createAssistantCapabilityTools } from "./create-assistant-capability-tools.js";
import { defaultSkillExecution } from "@skladno/shared";
import { assistantConversationLimits } from "../../agent/assistant-conversation-limits.js";

import { ASSISTANT_AGENT_EVENT } from "../../agent/events/assistant-agent-events.js";
import { MODEL_EXECUTION_ERROR } from "../../../model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../model-execution/errors/model-execution-error.js";
import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";
import { EDITORIAL_CAPABILITY } from "../catalog/editorial-capability-catalog.js";
import type { CompletionEvent } from "../../completion/completion-event.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { CommittedAuthorSkillChange } from "../../../skills/contracts/index.js";
import { AssistantToolProgressTracker } from "./assistant-tool-progress-tracker.js";
import { AuthorSkillChatActions } from "../../actions/author-skill-chat-actions.js";
import { createAuthorSkillIntentAuthorizer } from "../../actions/create-author-skill-intent-authorizer.js";
import { getExactCharacterReplacement } from "./assistant-character-replacement.js";
import { resolveRequestSkill } from "../../actions/resolve-request-skill.js";
import { getSkillCapabilities, getSkillOrchestrationInstructions } from "../../../skills/contracts/index.js";
import { getAssistantArticleExcerpt } from "../../requests/execution/assistant-engine-request.js";
import { getAssistantEditModeInstructions } from "./assistant-edit-mode-instructions.js";
import { AssistantCapabilityExecutor, type AssistantCapabilityExecutorDependencies } from "./assistant-capability-executor.js";
import { authorizeAssistantSkillTool } from "./authorize-assistant-skill-tool.js";


export class AssistantCapabilityLoop {
    private readonly authorSkillActions?: AuthorSkillChatActions;


    private readonly capabilityExecutor: AssistantCapabilityExecutor;


    constructor(private readonly dependencies: AssistantCapabilityExecutorDependencies) {
        if (dependencies.authorSkills)
            this.authorSkillActions = new AuthorSkillChatActions(
                dependencies.authorSkills,
                createAuthorSkillIntentAuthorizer(() => dependencies.engines.resolveAssistantActionIntentVerifier?.())
            );

        this.capabilityExecutor = new AssistantCapabilityExecutor(dependencies);
    }


    async qualifiesReplacement(request: PreparedAssistantRequest, replacement: string, signal: AbortSignal): Promise<boolean> {
        const verifier = this.dependencies.engines.resolveAssistantActionIntentVerifier?.();
        try {
            const source = request.scope.kind === "selection"
                ? request.article.content.slice(request.scope.startOffset, request.scope.endOffset)
                : request.article.content;
            if (replacement === getExactCharacterReplacement(request, source))
                return true;

            if (!verifier?.verifyReplacement)
                return false;

            return await verifier.verifyReplacement(request.authorMessage, source, replacement, request.scope.kind, signal);
        } catch {
            signal.throwIfAborted();
            return false;
        }
    }


    async authorizesArticleEditIntent(request: PreparedAssistantRequest, signal: AbortSignal): Promise<boolean> {
        const verifier = this.dependencies.engines.resolveAssistantActionIntentVerifier?.();
        if (!verifier)
            return false;

        try {
            return await verifier.verify(request.authorMessage, "apply_article_edit", { target: request.scope.kind }, signal);
        } catch {
            signal.throwIfAborted();
            return false;
        }
    }


    async *stream(request: PreparedAssistantRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        if (!request.execution.agent.streamAssistant || !this.dependencies.capabilities)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        const excerpt = getAssistantArticleExcerpt(request);
        const skills = this.loadRequestSkills(request);
        const selectedSkills = request.resolvedSkill ? [request.resolvedSkill] : [];
        request.loadedSkills ??= [...selectedSkills];
        const initialActiveCapabilities = await this.getRequestCapabilities(request, signal);

        const authorContext = request.authorMessage;
        let primary: CompletionEvent | undefined;
        const progress = new AssistantToolProgressTracker();
        const tools = createAssistantCapabilityTools(
            request,
            this.dependencies.capabilities,
            (definition, input, requestSignal) => this.capabilityExecutor.execute(
                request,
                excerpt,
                authorContext,
                definition,
                input,
                requestSignal,
                () => primary,
                (event) => {
                    primary = event;
                },
                (event) => progress.push(event),
            ),
            this.authorSkillActions?.tools(request) ?? [],
            (capability, input, readSignal) => authorizeAssistantSkillTool(
                this.dependencies.engines.resolveAssistantActionIntentVerifier?.(),
                this.dependencies.skills,
                request,
                capability,
                input,
                readSignal,
                this.dependencies.conversationHistory(request.articleId, assistantConversationLimits.maxHistoryMessages),
            ),
        );

        const editorialRequest = this.createAgentRequest(request, skills, selectedSkills, tools, initialActiveCapabilities);

        yield* progress.stream(request.execution.agent.streamAssistant(editorialRequest, signal), (event) => this.resolveStreamEvent(request, event, primary));
    }


    private loadRequestSkills(request: PreparedAssistantRequest) {
        const summaries = this.dependencies.skills.discover();
        const skills = this.dependencies.skills.load(summaries.map((skill) => skill.reference)).map(
            (skill) => request.resolvedSkill?.reference
                .id === skill.reference.id ? request.resolvedSkill : skill
        );
        request.resolvedSkill ??= skills.find((skill) => skill.reference.id === request.resolvedSkillId);
        if (request.resolvedSkillId && !request.resolvedSkill)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

        return skills;
    }


    private createAgentRequest(
        request: PreparedAssistantRequest,
        skills: ReturnType<AssistantCapabilityLoop["loadRequestSkills"]>,
        selectedSkills: ReturnType<AssistantCapabilityLoop["loadRequestSkills"]>,
        tools: import("../../agent/requests/assistant-agent-request.js").AssistantAgentRequest["tools"],
        initialActiveCapabilities: readonly string[] | undefined,
    ): import("../../agent/requests/assistant-agent-request.js").AssistantAgentRequest {
        return {
            message: request.authorMessage,
            interfaceLocale: request.interfaceLocale,
            article: "",
            scope: request.scope.kind,
            instructions: [
                ...selectedSkills.map(getSkillOrchestrationInstructions),
                ...(request.targetLanguage ? [{ kind: "target-language" as const, language: request.targetLanguage }] : []),
                ...getAssistantEditModeInstructions(request.editMode),
            ],
            history: this.dependencies.conversationHistory(request.articleId, assistantConversationLimits.maxHistoryMessages),
            skills: skills.filter(
                (skill) => (skill.scopes ?? ["article", "selection"]).includes(request.scope.kind)
            ).map(
                (skill) => ({
                    id: skill.reference.id,
                    name: skill.name,
                    description: skill.description,
                    instructions: getSkillOrchestrationInstructions(skill),
                    capabilities: getSkillCapabilities(
                        skill,
                        request.scope.kind
                    )
                })
            ),

            onSkillLoaded: (id: string) => {
                const skill = skills.find((candidate) => candidate.reference.id === id);
                if (skill)
                    resolveRequestSkill(request, skill, this.dependencies.assistant);
            },
            tools,
            observeOutcome: request.execution.observeOutcome,
            ...(initialActiveCapabilities ? { initialActiveCapabilities } : {}),
        };
    }


    private async getRequestCapabilities(request: PreparedAssistantRequest, signal: AbortSignal): Promise<readonly string[] | undefined> {
        if (request.resolvedSkill)
            return getSkillCapabilities(request.resolvedSkill, request.scope.kind);

        request.editIntentAuthorized = await this.authorizesArticleEditIntent(request, signal);
        return request.editIntentAuthorized ? [EDITORIAL_CAPABILITY.GENERATE_PROPOSAL] : undefined;
    }


    private resolveStreamEvent(request: PreparedAssistantRequest, event: AssistantAgentEvent, primary?: CompletionEvent): AssistantAgentEvent | undefined {
        if (event.type === ASSISTANT_AGENT_EVENT.TEXT_DELTA && (primary || request.editIntentAuthorized))
            return undefined;

        if (event.type !== ASSISTANT_AGENT_EVENT.COMPLETED)
            return event;

        return resolveCompletedEvent(request, event, primary);
    }


    commitPendingSkill(request: PreparedAssistantRequest): CommittedAuthorSkillChange | undefined {
        return this.authorSkillActions?.commit(request);
    }


    rollbackCreatedSkill(change: CommittedAuthorSkillChange): void {
        this.authorSkillActions?.rollback(change);
    }


    finishPendingSkillBestEffort(requestId: string): void {
        try {
            this.dependencies.authorSkills?.finishChange(requestId);
        } catch {
            return;
        }
    }


}


function resolveCompletedEvent(
    request: PreparedAssistantRequest,
    event: CompletionEvent,
    primary: CompletionEvent | undefined,
): CompletionEvent {
    if (primary)
        return primary;

    const awaitingTranslationLanguage = !request.explicitSkillId && !request.targetLanguage &&
        request.resolvedSkill?.execution?.capability === "translate";
    const skillRequiresArtifact = request.resolvedSkill &&
        (request.resolvedSkill.execution ?? defaultSkillExecution).capability !== "manage_skills" && !awaitingTranslationLanguage;
    if (request.execution.operation || skillRequiresArtifact)
        throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

    return event;
}
