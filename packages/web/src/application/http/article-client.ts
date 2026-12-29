import { createAssistantMessageHistoryPath,
    assistantOutcomeReportPath,
    type AssistantOutcomeReport,
    acceptProposalPath,
    assistantSkillsPath,
    assistantSkillRecoveryPath,
    type AssistantSkillRecoveryStatus,
    createArticleArchivePath,
    createArticleDraftPath,
    createArticlePinPath,
    createArticleRevisionsPath,
    articlesPath,
    createAssistantMessagesPath,
    createAssistantEditModePath,
    createAssistantApplyEditPath,
    createAssistantCheckpointPreviewPath,
    createAssistantCheckpointRestorePath,
    createAssistantRequestsPath,
    createAssistantClaimSelectionPath,
    createAssistantTranslationRejectionPath,
    createEditorialPath,
    createFactCheckResolutionPath,
    createFactChecksPath,
    HTTP_METHOD,
    pinnedArticleOrderPath,
    createProposalSummariesPath,
    restoreRevisionPath,
    type AcceptProposalInput,
    type Article,
    type ArticleDraft,
    type ArticleRevision,
    type AssistantEvent,
    type AssistantMessage,
    type AssistantEditMode,
    type AssistantSkillSummary,
    type AssistantCheckpointPreview,
    type RestoreAssistantCheckpointInput,
    type RestoreAssistantCheckpointResult,
    type CreateArticleInput,
    type EditorialEvent,
    type FactCheck,
    type FactCheckFinding,
    type ProposalChangeSummary,
    type SaveArticleDraftInput,
    type SaveArticleRevisionInput,
    type StartAssistantRequest,
    type StartEditorialRequest,
    type SummarizeProposalInput,
    type UpdateArticleInput,
    ApplicationClientError,
} from "@skladno/shared";

import { createApplicationClientError, parseAssistantEvent, streamEvents } from "./client-transport.js";
import { HttpSettingsClient } from "./settings-client.js";
import { articleSummariesPath, createArticlePath, createRevisionSummariesPath, createRevisionPath, type ArticleSummary, type ArticleRevisionSummary } from "@skladno/shared";


export abstract class HttpArticleClient extends HttpSettingsClient {
    async generateArticleAlternatives(articleId: string, input: import("@skladno/shared").ArticleAlternativesInput): Promise<string[]> {
        return this.request<string[]>(`${createArticlePath(articleId)}/alternatives`, { method: HTTP_METHOD.POST, body: JSON.stringify(input) });
    }


    async listArticleSummaries(): Promise<ArticleSummary[]> {
        return this.request<ArticleSummary[]>(articleSummariesPath);
    }


    async getArticle(articleId: string): Promise<Article> {
        return this.request<Article>(createArticlePath(articleId));
    }


    async listArticleRevisionSummaries(articleId: string): Promise<ArticleRevisionSummary[]> {
        return this.request<ArticleRevisionSummary[]>(createRevisionSummariesPath(articleId));
    }


    async getArticleRevision(articleId: string, revisionId: string): Promise<ArticleRevision> {
        return this.request<ArticleRevision>(createRevisionPath(articleId, revisionId));
    }


    async listAssistantSkills(): Promise<AssistantSkillSummary[]> {
        return this.request<AssistantSkillSummary[]>(assistantSkillsPath);
    }


    async getAssistantSkillRecovery(): Promise<AssistantSkillRecoveryStatus> {
        return this.request<AssistantSkillRecoveryStatus>(assistantSkillRecoveryPath);
    }


    async getAssistantOutcomeReport(): Promise<AssistantOutcomeReport> {
        return this.request<AssistantOutcomeReport>(assistantOutcomeReportPath);
    }


    async clearAssistantOutcomeReport(): Promise<void> {
        await this.request(assistantOutcomeReportPath, { method: HTTP_METHOD.DELETE });
    }


    async retryAssistantSkillRecovery(): Promise<AssistantSkillRecoveryStatus> {
        return this.request<AssistantSkillRecoveryStatus>(assistantSkillRecoveryPath, { method: HTTP_METHOD.POST });
    }


    async listArticles(): Promise<Article[]> {
        return this.request<Article[]>(articlesPath);
    }


    async createArticle(input: CreateArticleInput): Promise<Article> {
        return this.request<Article>(articlesPath, { method: HTTP_METHOD.POST, body: JSON.stringify(input) });
    }


    async updateArticle(articleId: string, input: UpdateArticleInput): Promise<Article> {
        return this.request<Article>(`${articlesPath}/${encodeURIComponent(articleId)}`, { method: HTTP_METHOD.PATCH, body: JSON.stringify(input) });
    }


    async deleteArticle(articleId: string): Promise<void> {
        await this.request<void>(`${articlesPath}/${encodeURIComponent(articleId)}`, { method: HTTP_METHOD.DELETE });
    }


    async setArticleArchived(articleId: string, archived: boolean): Promise<Article[]> {
        return this.request<Article[]>(createArticleArchivePath(articleId), { method: HTTP_METHOD.PUT, body: JSON.stringify({ archived }) });
    }


    async setArticlePinned(articleId: string, pinned: boolean): Promise<Article> {
        return this.request<Article>(createArticlePinPath(articleId), { method: HTTP_METHOD.PUT, body: JSON.stringify({ pinned }) });
    }


    async reorderPinnedArticles(articleIds: string[]): Promise<Article[]> {
        return this.request<Article[]>(pinnedArticleOrderPath, { method: HTTP_METHOD.PUT, body: JSON.stringify({ articleIds }) });
    }


    async saveArticleDraft(articleId: string, input: SaveArticleDraftInput): Promise<ArticleDraft> {
        return this.request<ArticleDraft>(createArticleDraftPath(articleId), { method: HTTP_METHOD.PUT, body: JSON.stringify(input) });
    }


    async discardArticleDraft(articleId: string, expectedDraftVersion: number): Promise<void> {
        await this.request<void>(`${createArticleDraftPath(articleId)}?expectedDraftVersion=${expectedDraftVersion}`, { method: HTTP_METHOD.DELETE });
    }


    async saveArticleRevision(articleId: string, input: SaveArticleRevisionInput): Promise<ArticleRevision> {
        return this.request<ArticleRevision>(createArticleRevisionsPath(articleId), { method: HTTP_METHOD.POST, body: JSON.stringify(input) });
    }


    async listArticleRevisions(articleId: string): Promise<ArticleRevision[]> {
        return this.request<ArticleRevision[]>(createArticleRevisionsPath(articleId));
    }


    async acceptProposal(articleId: string, input: AcceptProposalInput): Promise<ArticleRevision> {
        return this.request<ArticleRevision>(acceptProposalPath(articleId), { method: HTTP_METHOD.POST, body: JSON.stringify(input) });
    }


    async summarizeProposal(articleId: string, input: SummarizeProposalInput): Promise<ProposalChangeSummary[]> {
        return this.request<ProposalChangeSummary[]>(createProposalSummariesPath(articleId), { method: HTTP_METHOD.POST, body: JSON.stringify(input) });
    }


    async restoreRevision(articleId: string, revisionId: string): Promise<ArticleRevision> {
        return this.request<ArticleRevision>(restoreRevisionPath(articleId, revisionId), { method: HTTP_METHOD.POST });
    }


    async listAssistantMessageHistory(articleId: string): Promise<import("@skladno/shared").AssistantMessageHistory> {
        return this.request(createAssistantMessageHistoryPath(articleId));
    }


    async listAssistantMessages(articleId: string): Promise<AssistantMessage[]> {
        return this.request<AssistantMessage[]>(createAssistantMessagesPath(articleId));
    }


    async getAssistantEditMode(articleId: string): Promise<AssistantEditMode> {
        return this.request<AssistantEditMode>(createAssistantEditModePath(articleId));
    }


    async setAssistantEditMode(articleId: string, mode: AssistantEditMode): Promise<AssistantEditMode> {
        return this.request<AssistantEditMode>(createAssistantEditModePath(articleId), { method: HTTP_METHOD.PUT, body: JSON.stringify({ mode }) });
    }


    async applyAssistantEdit(articleId: string, messageId: string): Promise<ArticleRevision> {
        return this.request<ArticleRevision>(createAssistantApplyEditPath(articleId, messageId), { method: HTTP_METHOD.POST });
    }


    async setAssistantClaimSelected(articleId: string, requestId: string, claim: string, selected: boolean): Promise<void> {
        await this.request<void>(createAssistantClaimSelectionPath(articleId, requestId), { method: HTTP_METHOD.PUT, body: JSON.stringify({ claim, selected }) });
    }


    async streamAssistantRequest(articleId: string, input: StartAssistantRequest, onEvent: (event: AssistantEvent) => void, signal?: AbortSignal): Promise<void> {
        const response = await fetch(
            `${this.serviceUrl}${createAssistantRequestsPath(articleId)}`,
            {
                method: HTTP_METHOD.POST,
                headers: { "content-type": "application/json" },
                body: JSON.stringify(input),
                signal,
            }
        );
        if (!response.ok || !response.body) {
            const body: unknown = await response.json().catch(() => undefined);
            const payload = body && typeof body === "object" && "error" in body
                ? (body as { error: unknown }).error
                : undefined;

            throw createApplicationClientError(payload, response.status);
        }

        await streamEvents(
            response.body,
            parseAssistantEvent,
            (event) => {
                if (event.type === "error")
                    throw new ApplicationClientError(event.errorCode, undefined, response.status);

                onEvent(event);
            }
        );
    }


    async rejectTranslation(articleId: string, editorialArtifactId: string): Promise<void> {
        await this.request<void>(createAssistantTranslationRejectionPath(articleId, editorialArtifactId), { method: HTTP_METHOD.POST });
    }


    async previewAssistantCheckpoint(articleId: string, messageId: string): Promise<AssistantCheckpointPreview> {
        return this.request<AssistantCheckpointPreview>(createAssistantCheckpointPreviewPath(articleId, messageId));
    }


    async restoreAssistantCheckpoint(articleId: string, messageId: string, input: RestoreAssistantCheckpointInput): Promise<RestoreAssistantCheckpointResult> {
        return this.request<RestoreAssistantCheckpointResult>(createAssistantCheckpointRestorePath(articleId, messageId), { method: HTTP_METHOD.POST, body: JSON.stringify(input) });
    }


    async streamEditorial(articleId: string, input: StartEditorialRequest, onEvent: (event: EditorialEvent) => void, signal?: AbortSignal): Promise<void> {
        const response = await fetch(
            `${this.serviceUrl}${createEditorialPath(articleId)}`,
            {
                method: HTTP_METHOD.POST,
                headers: { "content-type": "application/json" },
                body: JSON.stringify(input),
                signal,
            }
        );

        if (!response.ok || !response.body)
            throw new ApplicationClientError("editorial_request_failed", { status: response.status }, response.status);

        await streamEvents(response.body, (data) => JSON.parse(data) as EditorialEvent, onEvent);
    }


    async listFactChecks(articleId: string): Promise<FactCheck[]> {
        return this.request<FactCheck[]>(createFactChecksPath(articleId));
    }


    async resolveFactCheckFinding(articleId: string, occurrenceId: string, resolution: NonNullable<FactCheckFinding["resolution"]>): Promise<void> {
        await this.request<void>(createFactCheckResolutionPath(articleId, occurrenceId), { method: HTTP_METHOD.PUT, body: JSON.stringify({ resolution }) });
    }
}
