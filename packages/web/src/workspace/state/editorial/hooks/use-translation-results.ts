import {
    defaultPublishLimitProfileId,
    failure,
    isPublishLimitProfileId,
    success,
    type ArticleSummary,
    type AssistantMessage,
    type PublishLimitProfileId,
    type Result,
    type TranslationMetadata,
} from "@skladno/shared";
import { useCallback, useRef, useState } from "react";
import { useIntl, type IntlShape } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import { useNotifications } from "../../../../notifications/NotificationProvider.js";
import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";
import { getTargetLanguageId } from "../editorial-language.js";
import type { EditorialResult } from "../contracts/editorial-result.js";
type TranslationResult = EditorialResult<{
    metadata: TranslationMetadata;
    content: string;
    editorialArtifactId?: string;
    resultId?: string;
    createdAt?: string;
}>;

type TranslationRefreshResult = Result<void, {
    messageId: "views.translationRefreshFailed" | "views.translationRefreshDraft" | "views.translationRefreshUnavailable" }>;


async function refreshLinkedTranslation(
    client: EditorialWorkspaceClient,
    workspace: ArticleWorkspaceState,
    target: ArticleSummary,
    result: TranslationResult,
    intl: IntlShape,
): Promise<TranslationRefreshResult> {
    const persisted = await client.getArticle(target.id);
    if (persisted.currentRevisionId !== target.currentRevisionId)
        return failure({ messageId: "views.translationRefreshFailed" });

    if (await workspace.getArticleContent(target) !== persisted.currentRevision.content || persisted.draft)
        return failure({ messageId: "views.translationRefreshDraft" });

    if (!result.value.editorialArtifactId)
        return failure({ messageId: "views.translationRefreshUnavailable" });

    await client.acceptProposal(
        target.id,
        {
            baseRevisionId: persisted.currentRevisionId,
            content: result.value.content,
            provenance: { kind: "accepted-translation" },
            translationRefresh: { editorialArtifactId: result.value.editorialArtifactId },
            interfaceLocale: intl.locale,
        }
    );

    await workspace.refreshArticle(target.id, true);
    workspace.selectArticle(target.id);

    return success(undefined);
}


export function useTranslationResults(client: EditorialWorkspaceClient, workspace: ArticleWorkspaceState) {
    const intl = useIntl();
    const { notifyError } = useNotifications();
    const [translationResults, setTranslationResults] = useState<TranslationResult[]>([]);
    const selectedArticleId = workspace.selectedArticle?.id;
    const currentContext = useRef({ workspace, translationResults });
    currentContext.current = { workspace, translationResults };

    const retainTranslation = useCallback(
        (result: TranslationResult) => {
            setTranslationResults(
                (current) => [
                    ...current.filter(
                        (item) => !result.value.editorialArtifactId || item.value.editorialArtifactId !== result.value.editorialArtifactId,
                    ),
                    { ...result, value: { ...result.value, resultId: result.value.editorialArtifactId, createdAt: new Date().toISOString() } },
                ]
            );
        },
        []
    );

    const replaceTranslations = useCallback(
        (articleId: string, messages: readonly AssistantMessage[] | undefined) => {
            const completed = (messages ?? []).flatMap(
                (message) =>
                    message.status === "completed" && message.translation && message.baseRevisionId
                        ? [
                            {
                                articleId,
                                baseRevisionId: message.baseRevisionId,
                                value: {
                                    ...message.translation,
                                    editorialArtifactId: message.editorialArtifactId,
                                    resultId: message.editorialArtifactId ?? message.id,
                                    createdAt: message.createdAt,
                                },
                            },
                        ]
                        : [],
            );
            const translations = [...new Map(completed.map((result) => [result.value.resultId, result])).values()];
            setTranslationResults((current) => [...current.filter((result) => result.articleId !== articleId), ...translations]);
        },
        []
    );

    const translations = translationResults.filter((result) => result.articleId === selectedArticleId);
    const translationStale = translations.some((result) => result.baseRevisionId !== workspace.selectedArticle?.currentRevisionId);

    const createTranslation = useCallback(
        async (resultId: string, target?: ArticleSummary) => {
            const article = workspace.selectedArticle;
            const translationResult = translations.find((result) => (result.value.resultId ?? result.value.editorialArtifactId) === resultId);
            if (
                !article ||
                !translationResult ||
                translationResult.baseRevisionId !== article.currentRevisionId ||
                workspace.content !== article.currentRevision.content
            )
                return;

            try {
                if (target) {
                    const refreshed = await refreshLinkedTranslation(client, workspace, target, translationResult, intl);
                    if (!refreshed.ok)
                        throw new Error(intl.formatMessage({ id: refreshed.messageId }));

                    return;
                }

                await createTranslatedEdition(
                    client,
                    workspace,
                    article,
                    translationResult,
                    {
                        intl,
                        isCurrent: () => translationStillCurrent(
                            currentContext.current.workspace,
                            currentContext.current.translationResults,
                            translationResult,
                        ),
                    }
                );
            } catch (error) {
                reportTranslationFailure(notifyError, intl, Boolean(target), error);
            }
        },
        [client, intl, notifyError, translations, workspace]
    );

    const rejectTranslation = useCallback(
        async (resultId: string) => {
            const article = workspace.selectedArticle;
            const translationResult = translations.find((result) => (result.value.resultId ?? result.value.editorialArtifactId) === resultId);
            if (!article || !translationResult?.value.editorialArtifactId)
                return;

            await client.rejectTranslation(article.id, translationResult.value.editorialArtifactId);
            setTranslationResults((current) => current.filter((result) => result !== translationResult));
        },
        [client, translations, workspace.selectedArticle]
    );

    return {
        translation: translations.at(-1)?.value.metadata,
        translations: translations.map((result) => ({ ...result.value, baseRevisionId: result.baseRevisionId })),
        translationStale,
        createTranslation,
        rejectTranslation,
        retainTranslation,
        replaceTranslations
    };
}


function translationStillCurrent(workspace: ArticleWorkspaceState, results: readonly TranslationResult[], result: TranslationResult): boolean {
    return workspace.selectedArticle?.id === result.articleId &&
        workspace.selectedArticle.currentRevisionId === result.baseRevisionId &&
        workspace.content === workspace.selectedArticle.currentRevision.content &&
        results.some(
            (item) => item.articleId === result.articleId &&
            item.value.resultId === result.value.resultId && item.value.editorialArtifactId === result.value.editorialArtifactId
        );
}


function translationPublishingProfile(articleProfile: unknown, configuredDefaultProfile: unknown): PublishLimitProfileId {
    let publishingProfileId: PublishLimitProfileId = defaultPublishLimitProfileId;
    if (isPublishLimitProfileId(configuredDefaultProfile))
        publishingProfileId = configuredDefaultProfile;

    if (isPublishLimitProfileId(articleProfile))
        publishingProfileId = articleProfile;

    return publishingProfileId;
}


async function createTranslatedEdition(
    client: EditorialWorkspaceClient,
    workspace: ArticleWorkspaceState,
    article: NonNullable<ArticleWorkspaceState["selectedArticle"]>,
    translationResult: TranslationResult,
    { intl, isCurrent }: { intl: IntlShape; isCurrent: () => boolean },
) {
    const translation = translationResult.value.metadata;
    const { defaultProfileId: configuredDefaultProfile } = await client.getPublishingSettings();
    if (!isCurrent())
        throw new Error(intl.formatMessage({ id: "workspace.createTranslationFailed" }));

    const publishingProfileId = translationPublishingProfile(article.publishingProfileId, configuredDefaultProfile);

    await workspace.create(
        {
            title: translation.title ?? article.title,
            content: translationResult.value.content,
            language: getTargetLanguageId(translationResult.value.metadata.targetLanguage),
            publishingProfileId,
            sourceArticleId: article.id,
            sourceRevisionId: translationResult.baseRevisionId,
            provenance: {
                kind: "accepted-translation",
                targetLanguage: translation.targetLanguage,
                ...(translationResult.value.editorialArtifactId
                    ? { editorialArtifactId: translationResult.value.editorialArtifactId }
                    : {}),
            },
        }
    );

}


function reportTranslationFailure(
    notifyError: ReturnType<typeof useNotifications>["notifyError"],
    intl: IntlShape,
    isRefresh: boolean,
    error: unknown,
): never {
    notifyError(
        error,
        {
            fallbackMessage: intl.formatMessage(
                {
                    id: isRefresh ? "views.translationRefreshFailed" : "workspace.createTranslationFailed",
                }
            ),
        }
    );
    throw error;
}
