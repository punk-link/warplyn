import {
    EDITORIAL_OPERATION, getPublishLimitProfile, isPublishLimitProfileId, normalizeWritingLanguage, success, type Article, type EditorialOperation,
} from "@skladno/shared";
import { APPLICATION_ERROR } from "@skladno/shared";
import type { StyleCorpusStore } from "../../../capabilities/ports/style-corpus-store.js";
import { prepareStyleTypography } from "../../../capabilities/contracts/capture-style-typography.js";
import type { PreparedAssistantRequest } from "./prepared-assistant-request.js";
import type { AssistantPreparationResult } from "./results/assistant-preparation-result.js";
import { preparationStep } from "./assistant-preparation-step.js";


export function captureAssistantArticleContext(
    store: StyleCorpusStore,
    article: Article,
    operation: EditorialOperation | undefined,
    targetLanguage?: string,
): AssistantPreparationResult<PreparedAssistantRequest["article"]> {
    const translation = operation === EDITORIAL_OPERATION.TRANSLATION;
    const styleArticle = translation ? { id: article.id, language: normalizeWritingLanguage(targetLanguage) } : article;
    const style = captureStyleContext(store, styleArticle, translation);
    if (!style.ok)
        return style;

    return success(
        {
            content: article.currentRevision.content,
            title: article.title,
            editorNotes: article.editorNotes,
            ...style.value,
            ...publishingLimit(article.publishingProfileId),
        }
    );
}


function captureStyleContext(
    store: StyleCorpusStore,
    article: { id: string; language?: string },
    translation: boolean,
): AssistantPreparationResult<Pick<PreparedAssistantRequest["article"], "styleContext">> {
    const corpus = store.getStyleCorpus();
    if (corpus.status !== "ready" || !corpus.profile)
        return success({});

    const capturedProfile = corpus.profile;
    const typography = translation ? undefined : store.getArticleTypography(article.id);
    const profile = preparationStep(
        prepareStyleTypography(
            capturedProfile,
            article.language,
            typography
        ),
        APPLICATION_ERROR.TYPOGRAPHY_RULES_INVALID
    );
    if (!profile.ok)
        return profile;

    return success(
        {
            styleContext: {
                profile: profile.value,
                articleRules: store.getArticleStyleRules(article.id),
            }
        }
    );
}


function publishingLimit(publishingProfileId?: string): { publishingCharacterLimit?: number } {
    return isPublishLimitProfileId(publishingProfileId)
        ? { publishingCharacterLimit: getPublishLimitProfile(publishingProfileId).characterLimit }
        : {};
}

