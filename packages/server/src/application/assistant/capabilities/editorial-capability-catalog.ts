import { APPLICATION_ERROR, EDITORIAL_OPERATION, type Article, type EditorialOperation, type StyleCorpus } from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../../errors/application-result.js";
import { unwrapApplicationResult } from "../../errors/unwrap-application-result.js";
import type { ArticleCatalog as ArticleService } from "./article-catalog.js";
import type { CatalogEventStreamer } from "../../capabilities/contracts/catalog-event-streamer.js";
import type { PublishingSettingsReader as PublishingService } from "./publishing-settings-reader.js";
import type { AssistantAgentEvent } from "../agent/assistant-agent-event.js";
import type { CapabilityEvent } from "../../capabilities/contracts/capability-event.js";
import { mapCapabilityEvents } from "./map-capability-events.js";
import type { StyleCorpusManager as StyleCorpusService } from "./style-corpus-manager.js";
import type { ActionCapabilityHandlers } from "./action-capability-handlers.js";
import { EDITORIAL_CAPABILITY } from "./editorial-capability-id.js";
import { EDITORIAL_CAPABILITY_INPUT } from "./editorial-capability-input.js";
import type { EditorialCapabilityContext } from "./editorial-capability-context.js";
import type { EditorialCapabilityDefinition } from "./editorial-capability-definition.js";
import type { EditorialCapabilityDiscoveryResult } from "./editorial-capability-discovery-result.js";
import type { EditorialCapabilityId } from "./editorial-capability-id.js";
import type { ReadCapability } from "./read-capability.js";
import type { ActionCapability } from "./action-capability.js";
import type { EditorialOperationClassification } from "./editorial-operation-classification.js";
import type { StreamContext } from "./editorial-stream-context.js";
import { editorialCapabilityDefinitions as definitions, editorialOperationClassifications as classifications } from "./editorial-capability-registry.js";
import { readProposalSummary, readEditorialCapability, type ArtifactStore, type FactChecksStore } from "./editorial-capability-catalog-readers.js";
import { isValidatedEditorialCapabilityCall } from "./editorial-capability-validation.js";

export { EDITORIAL_CAPABILITY } from "./editorial-capability-id.js";
export { EDITORIAL_CAPABILITY_INPUT } from "./editorial-capability-input.js";
export { editorialCapabilityDefinitions, editorialOperationClassifications, transportEvaluations } from "./editorial-capability-registry.js";
export { getActivityForEditorialOperation,
    getCapabilityForEditorialOperation,
    isValidatedEditorialCapabilityCall,
    validateEditorialCapabilityCoverage } from "./editorial-capability-validation.js";
export type { EditorialCapabilityContext } from "./editorial-capability-context.js";
export type { EditorialCapabilityDefinition, EditorialCapabilityResultKind } from "./editorial-capability-definition.js";
export type { EditorialCapabilityDiscoveryResult } from "./editorial-capability-discovery-result.js";
export type { EditorialCapabilityId } from "./editorial-capability-id.js";
export type { EditorialCapabilityInput } from "./editorial-capability-input.js";
export type { EditorialOperationClassification, EditorialOperationClassificationKind, WorkspaceDestination } from "./editorial-operation-classification.js";
export type { StreamContext } from "./editorial-stream-context.js";
export type { TransportEvaluation } from "./transport-evaluation.js";


function getCurrentArticle(articles: ArticleService, context: EditorialCapabilityContext): ApplicationResult<Article> {
    const article = articles.getArticle(context.articleId);
    if (!article)
        return failure(APPLICATION_ERROR.ARTICLE_NOT_FOUND, "not-found");

    if (article.currentRevisionId !== context.baseRevisionId)
        return failure(APPLICATION_ERROR.REVISION_CONFLICT, "conflict");

    return success(article);
}


function getEditorialOperationFor(input: StreamContext): ApplicationResult<EditorialOperation> {
    switch (input.capability) {
        case EDITORIAL_CAPABILITY.GENERATE_PROPOSAL:
            if (input.editorial.operation === EDITORIAL_OPERATION.THESIS_TO_NARRATIVE || input.editorial.operation === EDITORIAL_OPERATION.FLOW_REVISION)
                return success(input.editorial.operation);

            return failure(APPLICATION_ERROR.INVALID_REQUEST);
        case EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS:
            return success(EDITORIAL_OPERATION.FLOW_REVISION);
        case EDITORIAL_CAPABILITY.FACT_CHECK:
            return success(EDITORIAL_OPERATION.FACT_CHECK);
        case EDITORIAL_CAPABILITY.STYLE_REVIEW:
            return success(EDITORIAL_OPERATION.STYLE_REVIEW);
        case EDITORIAL_CAPABILITY.TRANSLATE:
            if (!input.article.targetLanguage?.trim())
                return failure(APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED);

            return success(EDITORIAL_OPERATION.TRANSLATION);
    }
}


function splitIntoWords(value: string): readonly string[] {
    const letterPattern = /[^\p{L}\p{N}]+/u;
    return value.toLowerCase().split(letterPattern).filter((word) => word.length > 1);
}


function calculateClassificationRank(query: string, entry: EditorialOperationClassification): number {
    const queryWords = new Set(splitIntoWords(query));
    return splitIntoWords([entry.id,
        entry.outcome,
        ...entry.aliases,
        entry.reason ?? ""].join(" ")).reduce((score,
        word) => score + (queryWords.has(word) ? 1 : 0),
    0);
}


function getStreamToolInput(input: StreamContext): Readonly<Record<string, string>> {
    if (input.capability === EDITORIAL_CAPABILITY.GENERATE_PROPOSAL)
        return { operation: input.editorial.operation ?? "" };

    if (input.capability === EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS)
        return { findingIds: input.factChecking?.findingIds ?? "" };

    if (input.capability === EDITORIAL_CAPABILITY.TRANSLATE)
        return { targetLanguage: input.article.targetLanguage ?? "" };

    return {};
}


function createEditorialRequest(input: StreamContext, operation: EditorialOperation) {
    return {
        requestId: input.requestId,
        ...(input.styleContext ? { styleContext: input.styleContext } : {}),
        articleContext: {
            articleId: input.context.articleId,
            ...(input.article.targetArticleCharacterLimit ? { targetArticleCharacterLimit: input.article.targetArticleCharacterLimit } : {}),
            ...(input.article.targetLanguage?.trim() ? { targetLanguage: input.article.targetLanguage.trim() } : {}),
            ...(input.article.content !== undefined ? { content: input.article.content } : {}),
            ...(input.article.selection ? { selection: true } : {}),
            ...(input.article.selectionContext ? { selectionContext: input.article.selectionContext } : {}),
            ...(input.article.surroundingCharacterCount !== undefined ? { surroundingCharacterCount: input.article.surroundingCharacterCount } : {}),
        },
        editorial: {
            operation,
            authorContext: input.editorial.authorContext,
            editorNoteGuidance: input.editorial.editorNoteGuidance,
            ...(input.editorial.skillId ? { skillId: input.editorial.skillId } : {}),
            ...(input.editorial.skill ? { skill: input.editorial.skill } : {}),
        },
        ...(input.capability === EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS
            ? { factChecking: {
                ...(input.factChecking?.skipClaim ? { skipClaim: input.factChecking.skipClaim } : {}),
                correctionSelection: {
                    expectedRevisionId: input.context.baseRevisionId,
                    occurrenceIds: input.factChecking!.findingIds!.split(",").map((id) => id.trim()),
                },
            } }
            : {}
        ),
        ...(input.capability !== EDITORIAL_CAPABILITY.GENERATE_FINDING_CORRECTIONS && input.factChecking?.skipClaim
            ? { factChecking: { skipClaim: input.factChecking.skipClaim } }
            : {}),
    };
}


export class EditorialCapabilityCatalog {
    constructor(
        private readonly articles: ArticleService,
        private readonly artifacts: ArtifactStore,
        private readonly publishing: PublishingService,
        private readonly editorial: CatalogEventStreamer<ReturnType<typeof createEditorialRequest>, CapabilityEvent>,
        private readonly styleCorpus: StyleCorpusService,
        private readonly factChecks: FactChecksStore,
        private readonly actions: ActionCapabilityHandlers
    ) { }


    getDefinitions(): readonly EditorialCapabilityDefinition[] {
        return definitions;
    }


    async generateAlternatives(context: EditorialCapabilityContext, type: string, content: string,
        signal: AbortSignal, authorInstructions?: string): Promise<import("@skladno/shared").ArticleAlternativeReview> {
        const article = unwrapApplicationResult(getCurrentArticle(this.articles, context));
        if (type !== "title" && type !== "opening" && type !== "discussion")
            return unwrapApplicationResult(failure(APPLICATION_ERROR.INVALID_REQUEST));

        const input: import("@skladno/shared").ArticleAlternativesInput = { kind: type, baseRevisionId: context.baseRevisionId, content };
        const suggestions = await this.articles.generateAlternatives(context.articleId, input, signal, authorInstructions);
        return { ...input, title: article.title, language: article.language, suggestions };
    }


    discover(query: string, scope: "article" | "selection"): readonly EditorialCapabilityDiscoveryResult[] {
        return classifications.filter((entry) => {
            if (!entry.capability)
                return true;

            const definition = definitions.find((candidate) => candidate.id === entry.capability);
            return scope === "article" || definition?.selectionCompatible === true;
        }).map((entry) => ({ entry, score: calculateClassificationRank(query, entry) }))
            .filter(({ score }) => score > 0)
            .sort((left, right) => right.score - left.score || left.entry.id.localeCompare(right.entry.id))
            .slice(0, 10)
            .map(({ entry }) => {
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
            });
    }


    read(input: { capability: ReadCapability; context: EditorialCapabilityContext; input?: Readonly<Record<string, string>> }): unknown;


    read(capability: ReadCapability, context: EditorialCapabilityContext, input?: Readonly<Record<string, string>>): unknown;


    read(capabilityOrInput: ReadCapability | { capability: ReadCapability; context: EditorialCapabilityContext; input?: Readonly<Record<string,
        string>> },
    suppliedContext?: EditorialCapabilityContext,
    suppliedInput: Readonly<Record<string,
        string>> = {}): unknown {
        const capability = typeof capabilityOrInput === "string" ? capabilityOrInput : capabilityOrInput.capability;
        const context = typeof capabilityOrInput === "string" ? suppliedContext : capabilityOrInput.context;
        const input = typeof capabilityOrInput === "string" ? suppliedInput : capabilityOrInput.input ?? {};

        return unwrapApplicationResult(this.readCapability(capability, context, input));
    }


    private readCapability(
        capability: ReadCapability, context: EditorialCapabilityContext | undefined, input: Readonly<Record<string, string>>,
    ): ApplicationResult<unknown> {

        if (!context || !isValidatedEditorialCapabilityCall(capability, input))
            return failure(APPLICATION_ERROR.INVALID_REQUEST);

        const article = getCurrentArticle(this.articles, context);
        if (!article.ok)
            return article;

        if (capability === EDITORIAL_CAPABILITY.INSPECT_PROPOSAL_SUMMARY)
            return readProposalSummary(this.artifacts, article.value.id, input.artifactId!);

        return success(readEditorialCapability(
            {
                articles: this.articles,
                artifacts: this.artifacts,
                publishing: this.publishing,
                styleCorpus: this.styleCorpus,
                factChecks: this.factChecks,
            },
            capability,
            article.value,
        ));
    }


    executeAction(capability: Extract<EditorialCapabilityId,
        "add_revision_to_style_corpus" | "rebuild_style_profile">,
        context: EditorialCapabilityContext): StyleCorpus;


    executeAction(capability: ActionCapability,
        context: EditorialCapabilityContext,
        input: Readonly<Record<string,
            string>>): Article | { rules: string } | StyleCorpus | { rejected: true };


    executeAction(capability: ActionCapability,
        context: EditorialCapabilityContext,
        input: Readonly<Record<string,
            string>> = {}): Article | { rules: string } | StyleCorpus | { rejected: true } {
        return unwrapApplicationResult(this.performAction(capability, context, input));
    }


    private performAction(
        capability: ActionCapability, context: EditorialCapabilityContext, input: Readonly<Record<string, string>>,
    ): ApplicationResult<Article | { rules: string } | StyleCorpus | { rejected: true }> {
        if (!context.authorizedActions?.includes(capability) || !isValidatedEditorialCapabilityCall(capability, input))
            return failure(APPLICATION_ERROR.INVALID_REQUEST);

        const article = getCurrentArticle(this.articles, context);
        if (!article.ok)
            return article;

        return this.actions[capability](article.value, input);
    }


    stream(input: StreamContext, signal: AbortSignal, staged = false): AsyncIterable<AssistantAgentEvent> {
        return unwrapApplicationResult(this.prepareStream(input, signal, staged));
    }


    private prepareStream(input: StreamContext, signal: AbortSignal, staged: boolean): ApplicationResult<AsyncIterable<AssistantAgentEvent>> {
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

        return success(mapCapabilityEvents(staged
            ? this.editorial.streamStaged(request, signal)
            : this.editorial.stream(request, signal)));
    }


}
