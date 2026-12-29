import { ASSISTANT_EVENT, type AssistantEvent, type AssistantMessage, type TimedTelemetryCapture } from "@skladno/shared";

import { AssistantCapabilityLoop } from "../capabilities/execution/assistant-capability-loop.js";
import { AssistantCompletionService } from "../completion/services/assistant-completion-service.js";
import { AssistantCompletionEventStreamer } from "./assistant-completion-event-streamer.js";
import { AssistantRequestPreparer } from "../requests/preparation/assistant-request-preparer.js";
import { assistantPreparationError } from "../requests/preparation/errors/assistant-preparation-error.js";
import { capturePreparationFailure } from "../requests/preparation/capture-preparation-failure.js";
import type { FactChecksStore } from "../ports/fact-checks-store.js";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import type { AssistantServiceRequest } from "../requests/assistant-service-request.js";
import type { AssistantStore } from "../ports/assistant-store.js";
import { ASSISTANT_AGENT_EVENT } from "../agent/events/assistant-agent-events.js";
import { MODEL_EXECUTION_ERROR } from "../../model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../model-execution/errors/model-execution-error.js";
import type { AssistantAgentEvent } from "../agent/events/assistant-agent-event.js";
import type { StyleCorpusStore } from "../../capabilities/ports/style-corpus-store.js";
import type { TelemetryObserver } from "../../telemetry/ports/telemetry-observer.js";
import { captureAssistantOutcome, getAiFailureCategory, withAiFailureStage } from "../../telemetry/contracts/ai-failure-category.js";
import { beginAiOperation, withAiOperation } from "../../telemetry/contracts/ai-operation-context.js";
import { captureModelUsage } from "../../telemetry/model-usage.js";
import { getAssistantRequestTimeoutMs, streamWithAssistantDeadline } from "../requests/assistant-request-deadline.js";
import { persistInterruptedFactCheck } from "../requests/preparation/interrupted-fact-check.js";
import { selectFactCheckFindings } from "../requests/preparation/assistant-selected-fact-check.js";
import { getAssistantRequestErrorCode } from "../requests/preparation/errors/assistant-request-error-code.js";
import type { SettingsStore } from "../../settings/ports/settings-store.js";
import { normalizeGeneralSettings } from "../../settings/contracts/application-settings-normalizers.js";
import { streamAssistantEngineEvents } from "../requests/execution/assistant-engine-request.js";
import { AssistantClaimSelector } from "../requests/preparation/assistant-claim-selector.js";
import { getAssistantInitialEvents } from "../requests/preparation/assistant-initial-events.js";
import { AssistantEditService } from "./assistant-edit-service.js";
import { initializeAssistantRequest } from "../requests/preparation/initialize-assistant-request.js";
import { completePromotedEdit } from "../completion/complete-promoted-edit.js";
import { AssistantOutcomeAggregates } from "../outcomes/assistant-outcome-aggregates.js";
import { AssistantOutcomeRun } from "../outcomes/assistant-outcome-run.js";
import { observeAssistantRun, recordAssistantOutcome } from "../outcomes/observe-assistant-run.js";
import { observeAssistantOutcome } from "../outcomes/assistant-outcome-observation.js";


interface AssistantServiceStores {
    settings: SettingsStore;
    assistant: AssistantStore;
    styleCorpus: StyleCorpusStore;
    factChecks: FactChecksStore;
}


export class AssistantService {
    readonly outcomes = new AssistantOutcomeAggregates();


    private readonly startedAt = new Map<string, ReturnType<typeof beginAiOperation>>();


    private readonly claimSelection = new AssistantClaimSelector();


    private readonly preparation: AssistantRequestPreparer;


    private readonly capabilityLoop: AssistantCapabilityLoop;


    private readonly completion: AssistantCompletionService;


    private readonly edits: AssistantEditService;


    private readonly completionEvents: AssistantCompletionEventStreamer;


    constructor(
        private readonly stores: AssistantServiceStores,
        private readonly articles: ConstructorParameters<typeof AssistantEditService>[2],
        private readonly telemetry: TelemetryObserver | undefined,
        preparation: AssistantRequestPreparer,
        capabilityLoop: AssistantCapabilityLoop,
        completion: AssistantCompletionService,
    ) {
        this.preparation = preparation;
        this.capabilityLoop = capabilityLoop;
        this.completion = completion;
        this.edits = new AssistantEditService(stores.assistant, stores.settings, articles);
        this.completionEvents = new AssistantCompletionEventStreamer(capabilityLoop, completion, this.claimSelection);
    }


    listMessageHistory(articleId: string): import("@skladno/shared").AssistantMessageHistory {
        return this.preparation.listMessageHistory(articleId);
    }


    listMessages(articleId: string): AssistantMessage[] {
        return this.preparation.listMessages(articleId);
    }


    getEditMode(articleId: string) {
        this.preparation.listMessages(articleId);
        return this.edits.getEditMode(articleId);
    }


    setEditMode(articleId: string, mode: Parameters<AssistantEditService["setEditMode"]>[1]) {
        this.preparation.listMessages(articleId);
        return this.edits.setEditMode(articleId, mode);
    }


    applyEdit(articleId: string, messageId: string) {
        return this.edits.applyEdit(articleId, messageId);
    }


    rejectTranslation(articleId: string, editorialArtifactId: string) {
        this.edits.rejectTranslation(articleId, editorialArtifactId);
    }


    previewCheckpoint(articleId: string, messageId: string) {
        return this.edits.previewCheckpoint(articleId, messageId);
    }


    restoreCheckpoint(articleId: string, messageId: string, tailToken: string, draftMode?: Parameters<AssistantEditService["restoreCheckpoint"]>[3]) {
        return this.edits.restoreCheckpoint(articleId, messageId, tailToken, draftMode);
    }


    prepare(request: AssistantServiceRequest): PreparedAssistantRequest {
        const observed = beginAiOperation(this.telemetry);
        try {
            const result = this.preparation.prepare(request);
            if (!result.ok)
                throw assistantPreparationError(result);

            const prepared = result.value;
            prepared.editMode = this.getEditMode(prepared.articleId);
            prepared.interfaceLocale ??= normalizeGeneralSettings(this.stores.settings.getSetting("application-general")?.value).interfaceLocale;
            this.startedAt.set(prepared.requestId, observed);

            return prepared;
        } catch (error) {
            recordAssistantOutcome(() => new AssistantOutcomeRun(this.outcomes, observed.elapsedMs()).finish("validation_failure"));
            capturePreparationFailure(observed, error);

            throw error;
        }
    }


    async *stream(request: PreparedAssistantRequest, signal: AbortSignal): AsyncIterable<AssistantEvent> {
        const observed = this.startedAt.get(request.requestId) ?? beginAiOperation(this.telemetry);
        this.startedAt.delete(request.requestId);
        yield* observeAssistantRun(this.outcomes, request, signal, withAiOperation(observed.operationId, this.streamObserved(request, signal, observed)));
    }


    private async *streamObserved(request: PreparedAssistantRequest, signal: AbortSignal, observed: TimedTelemetryCapture): AsyncIterable<AssistantEvent> {
        let initialized = false;
        try {
            request.execution.skipFactCheckClaim = this.claimSelection.start(request.articleId, request.requestId);
            initializeAssistantRequest(this.stores.assistant, request);
            initialized = true;
            yield* getAssistantInitialEvents(request);

            for await (const event of streamWithAssistantDeadline(
                (requestSignal) => this.streamRequestCompletion(
                    request,
                    requestSignal
                ),
                signal,
                getAssistantRequestTimeoutMs(this.stores.settings)
            )) {
                yield completePromotedEdit(event, request, this.articles);
            }

            this.captureRequestCompletion(request, signal, observed);
        } catch (error) {
            observeAssistantOutcome(request.execution.observeOutcome, "interrupted");
            if (error instanceof ModelExecutionError && (error.code === "invalid_output" || error.code === "incomplete_stream"))
                observeAssistantOutcome(request.execution.observeOutcome, "validation_failed");

            const partial = this.persistInterruptedRequest(request, signal, observed, initialized, error);

            if (partial) {
                captureAssistantOutcome(observed, "completed");
                yield { type: ASSISTANT_EVENT.COMPLETED, requestId: request.requestId, ...partial };
                return;
            }

            this.handleStreamFailure(request, signal, observed, initialized, error);
            throw error;
        } finally {
            this.claimSelection.finish(request.requestId);
        }
    }


    private captureRequestCompletion(request: PreparedAssistantRequest, signal: AbortSignal, observed: TimedTelemetryCapture): void {
        captureAssistantOutcome(observed, "completed");
        if (!signal.aborted)
            captureModelUsage(observed, request.execution.agent, "assistant");
    }


    private persistInterruptedRequest(
        request: PreparedAssistantRequest,
        signal: AbortSignal,
        observed: TimedTelemetryCapture,
        initialized: boolean,
        error: unknown
    ): ReturnType<AssistantCompletionService["persistPartialFactCheck"]> | undefined {
        try {
            request.execution.partialFactCheck = selectFactCheckFindings(request.execution.partialFactCheck, request.execution.skipFactCheckClaim);
            if (initialized)
                return persistInterruptedFactCheck(error, request, signal, this.completion);

            return undefined;
        } catch (persistenceError) {
            observeAssistantOutcome(request.execution.observeOutcome, "completion_started");
            this.handleStreamFailure(request, signal, observed, initialized, persistenceError);
            throw persistenceError;
        }
    }


    setClaimSelected(articleId: string, requestId: string, claim: string, selected: boolean): void {
        this.claimSelection.setSelected(articleId, requestId, claim, selected);
    }


    private async *streamRequestCompletion(request: PreparedAssistantRequest, signal: AbortSignal): AsyncIterable<AssistantEvent> {
        const completedEvent = yield* this.consumeEditorialEvents(request, signal);
        signal.throwIfAborted();
        if (!completedEvent)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM);

        observeAssistantOutcome(request.execution.observeOutcome, "completion_started");
        yield* withAiFailureStage(this.telemetry, "completion", signal, this.completionEvents.stream(request, completedEvent, signal));
    }


    private async *consumeEditorialEvents(
        request: PreparedAssistantRequest,
        signal: AbortSignal
    ): AsyncGenerator<AssistantEvent,
        AssistantAgentEvent | undefined> {
        let completedEvent: AssistantAgentEvent | undefined;
        for await (const event of this.streamEditorialEvents(request, signal)) {
            for (const activity of request.execution.capabilityActivities.splice(0))
                yield { type: ASSISTANT_EVENT.CAPABILITY_ACTIVITY, requestId: request.requestId, activity };

            if (event.type === ASSISTANT_AGENT_EVENT.COMPLETED)
                completedEvent = event;
            else if (event.type === ASSISTANT_AGENT_EVENT.FACT_CHECK_PROGRESS)
                request.execution.partialFactCheck = event.factCheck;
            else
                yield* this.completionEvents.stream(request, event, signal);
        }

        return completedEvent;
    }


    private handleStreamFailure(
        request: PreparedAssistantRequest,
        signal: AbortSignal,
        observed: TimedTelemetryCapture,
        initialized: boolean,
        error: unknown
    ): void {
        const cancelled = signal.aborted;
        if (initialized)
            this.stores.assistant.failRequest(
                request.requestId,
                cancelled ? "cancelled" : "failed",
                cancelled ? "request_cancelled" : getAssistantRequestErrorCode(error)
            );

        captureAssistantOutcome(observed, cancelled ? "cancelled" : "failed", cancelled ? "cancelled" : getAiFailureCategory(error));
    }


    private streamEditorialEvents(request: PreparedAssistantRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        return request.execution.usesCapabilityLoop
            ? withAiFailureStage(this.telemetry, "assistant_orchestration", signal, this.capabilityLoop.stream(request, signal))
            : this.streamEngineEvents(request, signal);
    }


    private streamEngineEvents(request: PreparedAssistantRequest, signal: AbortSignal): AsyncIterable<AssistantAgentEvent> {
        return streamAssistantEngineEvents(request, this.stores, signal);
    }


}
