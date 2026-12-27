import { type FactCheck } from "@skladno/shared";
import { useCallback, useEffect, useState } from "react";

import type { EditorialWorkspaceClient } from "../../../../application/client.js";

import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";

import type { EditorialResult } from "../contracts/editorial-result.js";


export function withFindingFreshness(factCheck: FactCheck, revisionId: string, content: string): FactCheck {
    const contentWhitespacePattern = /\s+/g;
    const normalizedContent = content.replace(contentWhitespacePattern, " ").toLowerCase();
    const claimWhitespacePattern = /\s+/g;

    return {
        ...factCheck,
        findings: factCheck.findings.map(
            (finding) => ({
                ...finding,
                stale:
                factCheck.reviewedRevisionId !== revisionId &&
                !finding.resolution &&
                !normalizedContent.includes(finding.claim.replace(claimWhitespacePattern, " ").toLowerCase()),
            })
        ),
    };
}


export function useFactCheckResults(client: EditorialWorkspaceClient, workspace: ArticleWorkspaceState) {
    const [factCheckResult, setFactCheckResult] = useState<EditorialResult<FactCheck[]>>();

    const loadFactChecks = useCallback(
        async () => {
            const article = workspace.selectedArticle;
            if (!article || !client.listFactChecks)
                return;

            const checks = await client.listFactChecks(article.id);
            setFactCheckResult({ articleId: article.id, baseRevisionId: article.currentRevisionId, value: checks });
        },
        [client, workspace.selectedArticle]
    );

    useEffect(
        () => {
            void loadFactChecks();
        },
        [loadFactChecks]
    );

    const { view, selectFactCheckRun, resetSelectedRun } = useFactCheckRunSelection(workspace.selectedArticle, factCheckResult);

    const resolveFactCheck = useCallback(
        async (findingId: string, resolution: NonNullable<FactCheck["findings"][number]["resolution"]>) => {
            const article = workspace.selectedArticle;
            if (!article || !client.resolveFactCheckFinding)
                return;

            await client.resolveFactCheckFinding(article.id, findingId, resolution);
            await loadFactChecks();
        },
        [client, loadFactChecks, workspace.selectedArticle]
    );

    const setFactCheck = useCallback(
        (result: EditorialResult<FactCheck>) => {
            setFactCheckResult((current) => ({ ...result, value: [result.value, ...(current?.articleId === result.articleId ? current.value : [])] }));
            resetSelectedRun();
        },
        [resetSelectedRun]
    );

    return {
        ...view,
        selectFactCheckRun,
        loadFactChecks,
        resolveFactCheck,
        setFactCheck,
    };
}


function selectFactCheckResult(
    article: ArticleWorkspaceState["selectedArticle"],
    factCheckResult: EditorialResult<FactCheck[]> | undefined,
    selectedRun: { articleId: string; revisionId: string; index: number } | undefined,
) {
    const factCheckRuns = factCheckResult && factCheckResult.articleId === article?.id ? factCheckResult.value : [];
    const selectedIndex =
        selectedRun && article && selectedRun.articleId === article.id && selectedRun.revisionId === article.currentRevisionId
            ? selectedRun.index
            : undefined;
    const viewedCheck = selectedIndex === undefined
        ? factCheckRuns.find((check) => check.reviewedRevisionId === article?.currentRevisionId)
        : factCheckRuns[selectedIndex];
    const factCheck = viewedCheck && article
        ? withFindingFreshness(viewedCheck, article.currentRevisionId, article.currentRevision.content)
        : undefined;
    const factCheckStale = Boolean(factCheck && factCheck.reviewedRevisionId !== article?.currentRevisionId);
    const factCheckHistorical =
        selectedIndex !== undefined &&
        selectedIndex !== factCheckRuns.findIndex((check) => check.reviewedRevisionId === article?.currentRevisionId);

    return { factCheck, factCheckRuns, selectedIndex, factCheckStale, factCheckHistorical };
}


function useFactCheckRunSelection(article: ArticleWorkspaceState["selectedArticle"], factCheckResult: EditorialResult<FactCheck[]> | undefined) {
    const [selectedRun, setSelectedRun] = useState<{ articleId: string; revisionId: string; index: number }>();
    const { selectedIndex, ...selectedView } = selectFactCheckResult(
        article,
        factCheckResult,
        selectedRun,
    );

    const selectFactCheckRun = useCallback(
        (index: number | undefined) => {
            setSelectedRun(article && index !== undefined ? { articleId: article.id, revisionId: article.currentRevisionId, index } : undefined);
        },
        [article]
    );

    const resetSelectedRun = useCallback(() => setSelectedRun(undefined), []);

    return { view: { ...selectedView, selectedFactCheckRun: selectedIndex }, selectFactCheckRun, resetSelectedRun };
}
