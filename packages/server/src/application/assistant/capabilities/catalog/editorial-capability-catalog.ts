import { APPLICATION_ERROR, type Article, type StyleCorpus } from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../../../errors/application-result.js";
import { unwrapApplicationResult } from "../../../errors/unwrap-application-result.js";
import type { ArticleCatalog as ArticleService } from "./article-catalog.js";
import type { CatalogEventStreamer } from "../../../capabilities/ports/catalog-event-streamer.js";
import type { PublishingSettingsReader as PublishingService } from "./publishing-settings-reader.js";
import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";
import type { CapabilityEvent } from "../../../capabilities/contracts/capability-event.js";
import { mapCapabilityEvents } from "./map-capability-events.js";
import type { StyleCorpusManager as StyleCorpusService } from "./style-corpus-manager.js";
import type { ActionCapabilityHandlers } from "./action-capability-handlers.js";
import { EDITORIAL_CAPABILITY } from "../definitions/editorial-capability-id.js";
import { EDITORIAL_CAPABILITY_INPUT } from "../definitions/editorial-capability-input.js";
import type { EditorialCapabilityContext } from "../definitions/editorial-capability-context.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";
import type { EditorialCapabilityDiscoveryResult } from "../definitions/results/editorial-capability-discovery-result.js";
import type { EditorialCapabilityId } from "../definitions/editorial-capability-id.js";
import type { ReadCapability } from "../definitions/read-capability.js";
import type { ActionCapability } from "../definitions/action-capability.js";
import type { EditorialCapabilityStreamContext } from "../definitions/editorial-capability-stream-context.js";
import { editorialCapabilityDefinitions as definitions, editorialOperationClassifications as classifications
} from "../definitions/editorial-capability-registry.js";
import { readProposalSummary, readEditorialCapability } from "./editorial-capability-catalog-readers.js";
import type { EditorialArtifactReader } from "./editorial-artifact-reader.js";
import type { FactCheckReader } from "./fact-check-reader.js";
import { isValidatedEditorialCapabilityCall } from "../definitions/editorial-capability-validation.js";
import {
    calculateClassificationRank, createEditorialRequest, getCurrentArticle, getEditorialOperationFor, getStreamToolInput,
} from "./editorial-capability-catalog-helpers.js";

export { EDITORIAL_CAPABILITY } from "../definitions/editorial-capability-id.js";
export { EDITORIAL_CAPABILITY_INPUT } from "../definitions/editorial-capability-input.js";
export { editorialCapabilityDefinitions, editorialOperationClassifications, transportEvaluations } from "../definitions/editorial-capability-registry.js";
export { getActivityForEditorialOperation,
    getCapabilityForEditorialOperation,
    isValidatedEditorialCapabilityCall,
    validateEditorialCapabilityCoverage } from "../definitions/editorial-capability-validation.js";


export class EditorialCapabilityCatalog {
    constructor(
        private readonly articles: ArticleService,
        private readonly artifacts: EditorialArtifactReader,
        private readonly publishing: PublishingService,
        private readonly editorial: CatalogEventStreamer<ReturnType<typeof createEditorialRequest>, CapabilityEvent>,
        private readonly styleCorpus: StyleCorpusService,
        private readonly factChecks: FactCheckReader,
        private readonly actions: ActionCapabilityHandlers
    ) { }


    getDefinitions(): readonly EditorialCapabilityDefinition[] {
        return definitions;
    }


    async generateAlternatives(
        context: EditorialCapabilityContext,
        type: string,
        content: string,
        signal: AbortSignal,
        authorInstructions?: string
    ): Promise<import("@skladno/shared").ArticleAlternativeReview> {
        const article = unwrapApplicationResult(getCurrentArticle(this.articles, context));
        if (type !== "title" && type !== "opening" && type !== "discussion")
            return unwrapApplicationResult(failure(APPLICATION_ERROR.INVALID_REQUEST));

        const input: import("@skladno/shared").ArticleAlternativesInput = { kind: type, baseRevisionId: context.baseRevisionId, content };
        const suggestions = await this.articles.generateAlternatives(context.articleId, input, signal, authorInstructions);

        return { ...input, title: article.title, language: article.language, suggestions };
    }


    discover(query: string, scope: "article" | "selection"): readonly EditorialCapabilityDiscoveryResult[] {
        return classifications.filter(
            (entry) => {
                if (!entry.capability)
                    return true;

                const definition = definitions.find((candidate) => candidate.id === entry.capability);
                return scope === "article" || definition?.selectionCompatible === true;
            }
        ).map((entry) => ({ entry, score: calculateClassificationRank(query, entry) }))
            .filter(({ score }) => score > 0)
            .sort((left, right) => right.score - left.score || left.entry.id.localeCompare(right.entry.id))
            .slice(0, 10)
            .map(
                ({ entry }) => {
                    const definition = entry.capability ? definitions.find((candidate) => candidate.id === entry.capability) : undefined;
                    return {
                        operationId: entry.id,
                        classification: entry.kind,
                        outcome: entry.outcome,
                        ...(definition && definition.input !== EDITORIAL_CAPABILITY_INPUT.NONE ? { requiredInput: definition.input } : {}),
                        ...(entry.capability ? { capability: entry.capability } : {}),
                        ...(entry.destination ? { destination: entry.destination } : {}),
                        ...(entry.reason ? { reason: entry.reason } : {})
                    };
                }
            );
    }


    read(input: { capability: ReadCapability; context: EditorialCapabilityContext; input?: Readonly<Record<string, string>> }): unknown;


    read(capability: ReadCapability, context: EditorialCapabilityContext, input?: Readonly<Record<string, string>>): unknown;


    read(
        capabilityOrInput: ReadCapability | { capability: ReadCapability; context: EditorialCapabilityContext; input?: Readonly<Record<string,
            string>> },
        suppliedContext?: EditorialCapabilityContext,
        suppliedInput: Readonly<Record<string,
            string>> = {}
    ): unknown {
        const capability = typeof capabilityOrInput === "string" ? capabilityOrInput : capabilityOrInput.capability;
        const context = typeof capabilityOrInput === "string" ? suppliedContext : capabilityOrInput.context;
        const input = typeof capabilityOrInput === "string" ? suppliedInput : capabilityOrInput.input ?? {};

        return unwrapApplicationResult(this.readCapability(capability, context, input));
    }


    private readCapability(
        capability: ReadCapability,
        context: EditorialCapabilityContext | undefined,
        input: Readonly<Record<string, string>>,
    ): ApplicationResult<unknown> {

        if (!context || !isValidatedEditorialCapabilityCall(capability, input))
            return failure(APPLICATION_ERROR.INVALID_REQUEST);

        const article = getCurrentArticle(this.articles, context);
        if (!article.ok)
            return article;

        if (capability === EDITORIAL_CAPABILITY.INSPECT_PROPOSAL_SUMMARY)
            return readProposalSummary(this.artifacts, article.value.id, input.artifactId!);

        return success(
            readEditorialCapability(
                {
                    articles: this.articles,
                    artifacts: this.artifacts,
                    publishing: this.publishing,
                    styleCorpus: this.styleCorpus,
                    factChecks: this.factChecks,
                },
                capability,
                article.value,
            )
        );
    }


    executeAction(capability: Extract<EditorialCapabilityId,
        "add_revision_to_style_corpus" | "rebuild_style_profile">,
        context: EditorialCapabilityContext): StyleCorpus;


    executeAction(capability: ActionCapability,
        context: EditorialCapabilityContext,
        input: Readonly<Record<string,
            string>>): Article | { rules: string } | StyleCorpus | { rejected: true };


    executeAction(
        capability: ActionCapability,
        context: EditorialCapabilityContext,
        input: Readonly<Record<string,
            string>> = {}
    ): Article | { rules: string } | StyleCorpus | { rejected: true } {
        return unwrapApplicationResult(this.performAction(capability, context, input));
    }


    private performAction(
        capability: ActionCapability,
        context: EditorialCapabilityContext,
        input: Readonly<Record<string, string>>,
    ): ApplicationResult<Article | { rules: string } | StyleCorpus | { rejected: true }> {
        if (!context.authorizedActions?.includes(capability) || !isValidatedEditorialCapabilityCall(capability, input))
            return failure(APPLICATION_ERROR.INVALID_REQUEST);

        const article = getCurrentArticle(this.articles, context);
        if (!article.ok)
            return article;

        return this.actions[capability](article.value, input);
    }


    stream(input: EditorialCapabilityStreamContext, signal: AbortSignal, staged = false): AsyncIterable<AssistantAgentEvent> {
        return unwrapApplicationResult(this.prepareStream(input, signal, staged));
    }


    private prepareStream(
        input: EditorialCapabilityStreamContext,
        signal: AbortSignal,
        staged: boolean,
    ): ApplicationResult<AsyncIterable<AssistantAgentEvent>> {
        const toolInput = getStreamToolInput(input);
        if (!isValidatedEditorialCapabilityCall(input.capability, toolInput))
            return failure(APPLICATION_ERROR.INVALID_REQUEST);

        const article = getCurrentArticle(this.articles, input.context);
        if (!article.ok)
            return article;

        const operation = getEditorialOperationFor(input);
        if (!operation.ok)
            return operation;

        const request = createEditorialRequest(input, operation.value);

        return success(
            mapCapabilityEvents(
                staged
                    ? this.editorial.streamStaged(request, signal)
                    : this.editorial.stream(request, signal)
            )
        );
    }


}
