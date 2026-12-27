import type { EditorialResult } from "./contracts/editorial-result.js";
import { useFactCheckResults } from "./hooks/use-fact-check-results.js";
import { useTranslationResults } from "./hooks/use-translation-results.js";
export { withFindingFreshness } from "./hooks/use-fact-check-results.js";
import { type AssistantEditorialResult, type FactCheck, type StyleReview } from "@skladno/shared";
import { useCallback, useState } from "react";

import type { EditorialWorkspaceClient } from "../../../application/client.js";

import type { ArticleWorkspaceState } from "../articles/article-workspace-state.js";


export function useEditorialResults(client: EditorialWorkspaceClient, workspace: ArticleWorkspaceState) {
    const [styleReviewResult, setStyleReviewResult] = useState<EditorialResult<StyleReview>>();
    const setStyleReview = useCallback(
        (articleId: string, baseRevisionId: string, value: StyleReview) => setStyleReviewResult({ articleId, baseRevisionId, value }),
        [],
    );
    const { setFactCheck, ...factChecks } = useFactCheckResults(client, workspace);
    const { retainTranslation, ...translationResults } = useTranslationResults(client, workspace);
    const selectedArticleId = workspace.selectedArticle?.id;
    const styleReview = styleReviewResult && styleReviewResult.articleId === selectedArticleId ? styleReviewResult.value : undefined;
    const styleReviewStale = Boolean(
        styleReviewResult &&
        styleReviewResult.articleId === selectedArticleId &&
        styleReviewResult.baseRevisionId !== workspace.selectedArticle?.currentRevisionId,
    );

    const applyResult = useCallback(
        (articleId: string, baseRevisionId: string, result: AssistantEditorialResult, editorialArtifactId?: string) => {
            if (result.factCheck)
                setFactCheck({ articleId, baseRevisionId, value: result.factCheck });

            if (result.styleReview)
                setStyleReviewResult({ articleId, baseRevisionId, value: result.styleReview });

            if (result.translation)
                retainTranslation({ articleId, baseRevisionId, value: { ...result.translation, editorialArtifactId } });
        },
        [retainTranslation, setFactCheck]
    );

    return {
        ...factChecks,
        ...translationResults,
        styleReview,
        styleReviewStale,
        applyResult,
        setFactCheck: (articleId: string, baseRevisionId: string, value: FactCheck) => setFactCheck({ articleId, baseRevisionId, value }),
        setStyleReview,
        retainTranslation,
    };
}
