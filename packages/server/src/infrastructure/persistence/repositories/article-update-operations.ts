import { normalizeArticleLanguage, isPublishLimitProfileId, type UpdateArticleInput } from "@skladno/shared";
import { requireArticleTitle, throwInvalidArticleRequest, throwUnsupportedPublishingProfile } from "./article-repository-errors.js";


export function getUpdatedArticleLanguage(input: UpdateArticleInput) {
    const language = normalizeArticleLanguage(input.language);
    if (input.language !== undefined && !language)
        throwInvalidArticleRequest();

    return language;
}


export function validateArticlePublishingProfile(input: UpdateArticleInput): void {
    if (input.publishingProfileId !== undefined && !isPublishLimitProfileId(input.publishingProfileId))
        throwUnsupportedPublishingProfile();
}


export function createArticleUpdateAssignments(input: UpdateArticleInput, language: ReturnType<typeof normalizeArticleLanguage>) {
    const assignments: string[] = [];
    const values: string[] = [];
    if (input.title !== undefined) {
        assignments.push("title = ?");
        values.push(requireArticleTitle(input.title));
    }

    if (language !== undefined) {
        assignments.push("language = ?");
        values.push(language);
    }

    if (input.publishingProfileId !== undefined) {
        assignments.push("publishing_profile_id = ?");
        values.push(input.publishingProfileId);
    }

    return { assignments, values };
}
