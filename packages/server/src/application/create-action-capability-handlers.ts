import { APPLICATION_ERROR } from "@skladno/shared";
import { failure, success } from "./errors/application-result.js";
import type { ActionCapabilityHandlers } from "./assistant/capabilities/catalog/action-capability-handlers.js";
import type { ArticleCatalog } from "./assistant/capabilities/catalog/article-catalog.js";
import type { PublishingSettingsReader } from "./assistant/capabilities/catalog/publishing-settings-reader.js";
import type { StyleCorpusManager } from "./assistant/capabilities/catalog/style-corpus-manager.js";
import type { AssistantStore } from "./assistant/ports/assistant-store.js";


export function createActionCapabilityHandlers(
    operations: {
        articles: Pick<ArticleCatalog, "updateArticle">;
        publishing: PublishingSettingsReader;
        styleCorpus: Pick<StyleCorpusManager, "setArticleRules" | "includeArticleRevision" | "rebuild">;
        assistant: Pick<AssistantStore, "rejectTranslation">;
    }
): ActionCapabilityHandlers {
    return {
        rename_article: (article, input) => success(operations.articles.updateArticle(article.id, { title: input.title!.trim() })),
        change_article_language: (article, input) => success(operations.articles.updateArticle(article.id, { language: input.language! })),
        assign_publishing_profile: (article, input) => {
            const settings = operations.publishing.getSettings();
            if (input.profileId!.startsWith("custom-") && !settings.customProfiles.some((profile) => profile.id === input.profileId))
                return failure(APPLICATION_ERROR.UNSUPPORTED_PUBLISHING_PROFILE);

            return success(operations.articles.updateArticle(article.id, { publishingProfileId: input.profileId! }));
        },
        set_article_style_rules: (article, input) => success({ rules: operations.styleCorpus.setArticleRules(article.id, input.rules ?? "") }),
        add_revision_to_style_corpus: (article) => operations.styleCorpus.includeArticleRevision(article.id, article.currentRevisionId),
        rebuild_style_profile: () => success(operations.styleCorpus.rebuild()),
        reject_translation: (article, input) => {
            if (!operations.assistant.rejectTranslation(article.id, input.artifactId!))
                return failure(APPLICATION_ERROR.INVALID_REQUEST);

            return success({ rejected: true });
        },
    };
}
