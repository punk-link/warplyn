import { APPLICATION_ERROR, EDITORIAL_OPERATION, type Article } from "@skladno/shared";
import { failure, success, type ApplicationResult } from "../../errors/application-result.js";
import type { EditorialEngine } from "../engine/ports/editorial-engine.js";
import type { EditorialEngineResolver } from "../engine/ports/editorial-engine-resolver.js";
import type { EditorialStreamContext } from "./editorial-stream-context.js";
import type { EditorialServiceStores } from "../composition/editorial-service-stores.js";
import type { EditorialServiceRequest } from "../requests/editorial-service-request.js";
import { correctionContext, prepareCorrectionSelection } from "../fact-checking/verified-correction-selection.js";
import { TypographyLocalEngine } from "../style/typography/typography-local-engine.js";
import { prepareStyleContext } from "../style/prepare-style-review-profile.js";


type Stores = EditorialServiceStores;
type EditorialArticleStore = Stores["articles"];
type EditorialSessionStore = Stores["sessions"];
type EditorialStyleCorpusStore = Stores["styleCorpus"];
type FactChecksStore = Stores["factChecks"];


type EditorialContinuationScope = NonNullable<EditorialEngine["continuationScope"]>;


export function prepareEditorialStream(
    articles: EditorialArticleStore,
    sessions: EditorialSessionStore,
    styleCorpus: EditorialStyleCorpusStore,
    factChecks: FactChecksStore,
    engines: EditorialEngineResolver,
    sessionContinuationEnabled: boolean,
    request: EditorialServiceRequest,
): ApplicationResult<EditorialStreamContext> {
    const article = articles.getArticle(request.articleContext.articleId);
    if (!article)
        return failure(APPLICATION_ERROR.ARTICLE_NOT_FOUND, "not-found");

    const correction = getVerifiedCorrection(request, article, factChecks);
    if (!correction.ok)
        return correction;

    const factCheck = request.editorial.operation === EDITORIAL_OPERATION.FACT_CHECK;
    const translation = request.editorial.operation === EDITORIAL_OPERATION.TRANSLATION;
    const style = prepareStyleContext(request.editorial, styleCorpus, article, request.styleContext, request.articleContext.targetLanguage);
    if (!style.ok)
        return style;

    const preparedEngine = prepareEditorialEngine(request, engines, sessions, factCheck, translation, sessionContinuationEnabled);
    if (!preparedEngine.ok)
        return preparedEngine;

    const prepared = preparedEngine.value;
    const continuation = createContinuationContext(prepared.continuationScope, prepared.previousResponseId);

    return success(
        {
            article,
            engine: prepared.engine,
            operation: { factCheck, translation },
            ...correction.value,
            ...(style.value ? { style: style.value } : {}),
            ...(continuation ? { continuation } : {}),
        }
    );
}


interface PreparedEditorialEngine {
    engine: EditorialEngine;
    continuationScope: EditorialContinuationScope | undefined;
    previousResponseId: string | undefined;
}


function prepareEditorialEngine(
    request: EditorialServiceRequest,
    engines: EditorialEngineResolver,
    sessions: EditorialSessionStore,
    factCheck: boolean,
    translation: boolean,
    sessionContinuationEnabled: boolean,
): ApplicationResult<PreparedEditorialEngine> {
    const engine: EditorialEngine | undefined = request.editorial.reviewMode
        ? new TypographyLocalEngine()
        : engines.resolve(request.editorial.operation, request.editorial.skillId);
    if (!engine)
        return failure(APPLICATION_ERROR.EDITORIAL_CONFIGURATION_MISSING);

    const continuationScope = engine.continuationScope;
    const previousResponseId = request.editorial.reviewMode
        ? undefined
        : prepareContinuation(
            sessions,
            request.articleContext.articleId,
            !factCheck && !translation,
            sessionContinuationEnabled,
            continuationScope
        );

    return success({ engine, continuationScope, previousResponseId });
}


function createContinuationContext(
    scope: EditorialContinuationScope | undefined,
    previousResponseId: string | undefined,
): EditorialStreamContext["continuation"] | undefined {
    if (!scope && !previousResponseId)
        return undefined;

    return {
        ...(scope ? { scope } : {}),
        ...(previousResponseId ? { previousResponseId } : {}),
    };
}


function prepareContinuation(
    sessions: EditorialSessionStore,
    articleId: string,
    eligible: boolean,
    enabled: boolean,
    scope: EditorialContinuationScope | undefined,
): string | undefined {
    const session = eligible && enabled ? sessions.getEditorialSession(articleId) : undefined;
    const token = getMatchingContinuationToken(session, scope);
    if (!enabled || (session && !token))
        sessions.removeEditorialSession(articleId);

    return token;
}


function getVerifiedCorrection(
    request: EditorialServiceRequest,
    article: Article,
    factChecks: FactChecksStore,
): ApplicationResult<Pick<EditorialStreamContext, "correction">> {
    const selection = request.factChecking?.correctionSelection;
    if (!selection)
        return success({});

    if (request.editorial.operation !== EDITORIAL_OPERATION.FLOW_REVISION || article.currentRevisionId !== selection.expectedRevisionId)
        return failure(APPLICATION_ERROR.FACT_CORRECTION_SELECTION_INVALID, "conflict");

    const findings = prepareCorrectionSelection(
        factChecks.listFactChecks(request.articleContext.articleId),
        article.currentRevisionId,
        selection.occurrenceIds,
    );

    return findings.ok ? success({ correction: { selection, context: correctionContext(findings.value) } }) : findings;
}


function getMatchingContinuationToken(
    session: import("@skladno/shared").EditorialSession | undefined,
    scope: EditorialContinuationScope | undefined,
): string | undefined {
    if (!session?.continuationToken || !scope)
        return undefined;

    if (session.connectionId !== scope.connectionId || session.provider !== scope.provider || session.model !== scope.model)
        return undefined;

    return session.continuationToken;
}
