import { createTextProposal, type AssistantEditorialResult, type AssistantMessage } from "@skladno/shared";
import { useCallback } from "react";


import { type ProposalBase } from "../../contracts/proposal-base.js";
import { findLatestRestorableProposal } from "../latest-restorable-proposal.js";
import { restoredAcceptance, restoredProposalBase } from "../proposal-acceptance-recovery.js";
import { ProposalActionsInput, ProposalSetters } from "../../contracts/proposal-actions-input.js";
import { loadProposalDecisions } from "../../review/proposal-decision-storage.js";
import { canRecoverProposal } from "../proposal-recovery.js";


export function useAssistantProposalRecovery(
    {
        workspace,
        base,
        results,
        recovery,
        summaries: { setProposalSummaries, setProposalSummaryLocale },
    }: {
        workspace: ProposalActionsInput["workspace"];
        base: ProposalBase | undefined;
        results: ProposalActionsInput["results"];
        recovery: ProposalActionsInput["recovery"];
        summaries: ProposalActionsInput["summaries"];
    },
    setters: Pick<ProposalSetters, "setBase" | "setDecisions" | "setProposal">,
) {
    const { articleIds: restoredArticleIds, dates: recoveredDates } = recovery;
    const { applyResult, replaceTranslations } = results;
    const { setBase, setDecisions, setProposal } = setters;
    const applyAssistantResult = useCallback(
        (articleId: string, baseRevisionId: string, result: AssistantEditorialResult, editorialArtifactId?: string) => {
            const article = workspace.articles.find((item) => item.id === articleId);
            if (!article)
                return;

            if (result.proposal) {
                restoredArticleIds.current.delete(articleId);
                recoveredDates.current.delete(articleId);
                setBase(
                    {
                        articleId,
                        content: workspace.content,
                        revisionId: baseRevisionId,
                        typography: result.styleReview?.typography,
                        ...(editorialArtifactId ? { editorialArtifactId } : {}),
                    }
                );
                setProposal(result.proposal);
                setProposalSummaries({});
                setProposalSummaryLocale(undefined);
                setDecisions({});
            }

            applyResult(articleId, baseRevisionId, result, editorialArtifactId);
        },
        [
            applyResult,
            restoredArticleIds,
            recoveredDates,
            setBase,
            setDecisions,
            setProposal,
            setProposalSummaries,
            setProposalSummaryLocale,
            workspace.articles,
            workspace.content
        ]
    );

    const restoreAssistantProposal = useCallback(
        (messages: AssistantMessage[] | undefined) => {
            const article = workspace.selectedArticle;
            if (!article)
                return;

            replaceTranslations(article.id, messages);
            const message = findLatestRestorableProposal(messages);
            if (!message || !canRecoverProposal(article.id, message.createdAt, base, recovery))
                return;

            restoredArticleIds.current.add(article.id);
            recoveredDates.current.set(article.id, message.createdAt);

            const restoredReview = createTextProposal(message.baseRevisionContent!, message.proposalContent!);
            const acceptance = restoredAcceptance(article, message, restoredReview);
            setBase(restoredProposalBase(article, message, Boolean(acceptance)));
            setProposal(message.proposalContent!);
            setProposalSummaries(Object.fromEntries((message.proposalSummaries ?? []).map((summary) => [summary.changeId, summary.summary])));
            setProposalSummaryLocale(message.proposalSummaryLocale);
            setDecisions(acceptance ?? loadProposalDecisions(restoredProposalBase(article, message, false)));

        },
        [
            replaceTranslations,
            restoredArticleIds,
            recoveredDates,
            recovery,
            base,
            setBase,
            setDecisions,
            setProposal,
            setProposalSummaries,
            setProposalSummaryLocale,
            workspace.selectedArticle
        ]
    );

    return { applyAssistantResult, restoreAssistantProposal };
}
