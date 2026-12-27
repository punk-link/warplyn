import type { IncomingMessage, ServerResponse } from "node:http";
import {
    APPLICATION_ERROR, HTTP_STATUS, normalizeArticleLanguage, isPublishLimitProfileId, isEditorNoteChange,
    type AcceptProposalInput, type CreateArticleInput, type SaveArticleRevisionInput, type UpdateArticleInput,
} from "@skladno/shared";

import { ArticleService } from "../../application/articles/services/article-service.js";
import { ApplicationServiceError } from "../errors/application-error.js";
import { parseObject, parseString, readJson, writeJson } from "../transport/json.js";


function getDraftVersion(value: unknown): number {
    if (!Number.isInteger(value) || typeof value !== "number" || value < 1)
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return value;
}


function requireArticle(articleId: string, articles: ArticleService): void {
    if (!articles.getArticle(articleId))
        throw new ApplicationServiceError(APPLICATION_ERROR.ARTICLE_NOT_FOUND, HTTP_STATUS.NOT_FOUND);
}


export async function articleAlternativesRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService) {
    writeJson(response, HTTP_STATUS.OK, await articles.generateAlternatives(articleId, await readJson(request)));
}


export async function createArticleRoute(request: IncomingMessage, response: ServerResponse, articles: ArticleService): Promise<void> {
    const body = parseObject(await readJson(request));
    const publishingProfileId = parsePublishingProfile(body.publishingProfileId);
    const language = parseLanguage(body.language);

    const input: CreateArticleInput = {
        title: parseString(body.title, "title"),
        content: parseString(body.content, "content"),
        ...(language === undefined ? {} : { language }),
        ...(body.audience === undefined ? {} : { audience: parseString(body.audience, "audience") }),
        ...(publishingProfileId === undefined ? {} : { publishingProfileId }),
        ...(body.sourceArticleId === undefined ? {} : { sourceArticleId: parseString(body.sourceArticleId, "sourceArticleId") }),
        ...(body.sourceRevisionId === undefined ? {} : { sourceRevisionId: parseString(body.sourceRevisionId, "sourceRevisionId") }),
    };

    writeJson(response, HTTP_STATUS.CREATED, articles.createArticle(input));
}


export function listArticlesRoute(response: ServerResponse, articles: ArticleService): void {
    writeJson(response, HTTP_STATUS.OK, articles.listArticles());
}


export async function updateArticleRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService): Promise<void> {
    requireArticle(articleId, articles);
    const input = parseArticleUpdateInput(parseObject(await readJson(request)));
    writeJson(response, HTTP_STATUS.OK, articles.updateArticle(articleId, input));
}


function parseArticleUpdateInput(body: Record<string, unknown>): UpdateArticleInput {
    const title = body.title === undefined ? undefined : parseString(body.title, "title");
    const editorNoteChange = parseEditorNoteChange(body.editorNoteChange);
    validateArticleUpdateFields(body.regenerateTitle);

    const language = parseLanguage(body.language);
    const publishingProfileId = parsePublishingProfile(body.publishingProfileId);

    const input: UpdateArticleInput = {
        ...(body.regenerateTitle === undefined ? {} : { regenerateTitle: body.regenerateTitle as boolean }),
        ...(editorNoteChange === undefined ? {} : { editorNoteChange }),
        ...(title === undefined ? {} : { title }),
        ...(language === undefined ? {} : { language }),
        ...(publishingProfileId === undefined ? {} : { publishingProfileId }),
    };

    if (Object.keys(input).length === 0)
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return input;
}


function validateArticleUpdateFields(regenerateTitle: unknown): void {
    if (regenerateTitle !== undefined && typeof regenerateTitle !== "boolean")
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);
}


function parseEditorNoteChange(value: unknown): UpdateArticleInput["editorNoteChange"] {
    if (value === undefined)
        return undefined;

    if (!isEditorNoteChange(value))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return value;
}


function parseLanguage(value: unknown): CreateArticleInput["language"] {
    if (value === undefined)
        return undefined;

    const language = parseString(value, "language");
    if (!normalizeArticleLanguage(language))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return language;
}


function parsePublishingProfile(value: unknown): CreateArticleInput["publishingProfileId"] {
    if (value === undefined)
        return undefined;

    const profile = parseString(value, "publishingProfileId");
    if (!isPublishLimitProfileId(profile))
        throw new ApplicationServiceError(APPLICATION_ERROR.UNSUPPORTED_PUBLISHING_PROFILE, HTTP_STATUS.BAD_REQUEST);

    return profile;
}


export function deleteArticleRoute(response: ServerResponse, articleId: string, articles: ArticleService): void {
    requireArticle(articleId, articles);

    articles.deleteArticle(articleId);
    response.writeHead(HTTP_STATUS.NO_CONTENT);
    response.end();
}


export async function setArticleArchivedRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService): Promise<void> {
    requireArticle(articleId, articles);
    const archived = parseObject(await readJson(request)).archived;
    if (typeof archived !== "boolean")
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    writeJson(response, HTTP_STATUS.OK, articles.setArticleArchived(articleId, archived));
}


export async function setArticlePinnedRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService): Promise<void> {
    requireArticle(articleId, articles);
    const pinned = parseObject(await readJson(request)).pinned;
    if (typeof pinned !== "boolean")
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    writeJson(response, HTTP_STATUS.OK, articles.setArticlePinned(articleId, pinned));
}


export async function reorderPinnedArticlesRoute(request: IncomingMessage, response: ServerResponse, articles: ArticleService): Promise<void> {
    const articleIds = parseObject(await readJson(request)).articleIds;
    if (!Array.isArray(articleIds) || articleIds.some((articleId) => typeof articleId !== "string"))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    writeJson(response, HTTP_STATUS.OK, articles.reorderPinnedArticles(articleIds));
}


export async function saveDraftRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService): Promise<void> {
    requireArticle(articleId, articles);

    const body = parseObject(await readJson(request));
    const expectedDraftVersion = body.expectedDraftVersion;
    writeJson(
        response,
        HTTP_STATUS.OK,
        articles.saveDraft(
            articleId,
            {
                content: parseString(body.content, "content"),
                baseRevisionId: parseString(body.baseRevisionId, "baseRevisionId"),
                ...(expectedDraftVersion === undefined ? {} : { expectedDraftVersion: getDraftVersion(expectedDraftVersion) }),
            }
        )
    );
}


export function discardDraftRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService): void {
    requireArticle(articleId, articles);

    const expectedDraftVersion = new URL(request.url ?? "/", "http://localhost").searchParams.get("expectedDraftVersion");
    articles.discardDraft(articleId, getDraftVersion(Number(expectedDraftVersion)));
    response.writeHead(HTTP_STATUS.NO_CONTENT);
    response.end();
}


export async function saveRevisionRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService): Promise<void> {
    requireArticle(articleId, articles);

    const body = parseObject(await readJson(request));
    const expectedDraftVersion = body.expectedDraftVersion;
    const interfaceLocale = body.interfaceLocale === undefined ? undefined : parseString(body.interfaceLocale, "interfaceLocale");
    const input: SaveArticleRevisionInput = {
        content: parseString(body.content, "content"),
        baseRevisionId: parseString(body.baseRevisionId, "baseRevisionId"),
        ...(expectedDraftVersion === undefined ? {} : { expectedDraftVersion: getDraftVersion(expectedDraftVersion) }),
        ...(interfaceLocale === undefined ? {} : { interfaceLocale }),
    };

    writeJson(response, HTTP_STATUS.CREATED, await articles.saveRevisionWithDescription(articleId, input, new AbortController().signal));
}


export function listRevisionsRoute(response: ServerResponse, articleId: string, articles: ArticleService): void {
    requireArticle(articleId, articles);

    writeJson(response, HTTP_STATUS.OK, articles.listRevisions(articleId));
}


export async function acceptProposalRoute(request: IncomingMessage, response: ServerResponse, articleId: string, articles: ArticleService): Promise<void> {
    requireArticle(articleId, articles);

    const body = parseObject(await readJson(request));
    const provenance = body.provenance;
    if (typeof provenance !== "object" || provenance === null || Array.isArray(provenance))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    const input: AcceptProposalInput = {
        baseRevisionId: parseString(body.baseRevisionId, "baseRevisionId"),
        content: parseString(body.content, "content"),
        ...(body.interfaceLocale === undefined ? {} : { interfaceLocale: parseString(body.interfaceLocale, "interfaceLocale") }),
        provenance: provenance as Record<string, unknown>,
        ...(body.translationRefresh === undefined ? {} : {
            translationRefresh: {
                editorialArtifactId: parseString(parseObject(body.translationRefresh).editorialArtifactId, "editorialArtifactId"),
            }
        }),
    };

    writeJson(response, HTTP_STATUS.CREATED, await articles.acceptProposalWithDescription(articleId, input, new AbortController().signal));
}


export async function restoreRevisionRoute(response: ServerResponse, articleId: string, revisionId: string, articles: ArticleService): Promise<void> {
    requireArticle(articleId, articles);

    writeJson(response, HTTP_STATUS.CREATED, await articles.restoreRevisionWithTitle(articleId, revisionId));
}
