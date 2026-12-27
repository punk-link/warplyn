import { type ProposalStore } from "../../hooks/use-proposal-store.js";

import type { IntlShape } from "react-intl";
import { createTextProposal } from "@skladno/shared";
import { useMemo } from "react";


import { useNotifications } from "../../../../../notifications/NotificationProvider.js";
import type { ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";


import { loadProposalReplacements, saveProposalReplacements } from "../proposal-decision-storage.js";
import { useProposalEdits } from "../proposal-edit-state.js";


export function useProposalReviewEdits(
    store: ProposalStore,
    article: ArticleWorkspaceState["selectedArticle"],
    reporting: { intl: IntlShape; notifyError: ReturnType<typeof useNotifications>["notifyError"] },
) {
    const { intl, notifyError } = reporting;
    const { proposal, base, state } = store.values;
    const articleId = article?.id;
    const proposalArticleId = base?.articleId;
    const baseContent = base?.content;
    const review = useMemo(
        () => baseContent !== undefined && proposalArticleId === articleId ? createTextProposal(baseContent, proposal) : undefined,
        [proposalArticleId, baseContent, proposal, articleId]
    );
    const accepted = base?.accepted === true;
    const stale = Boolean(article && base?.articleId === article.id && base.revisionId !== article.currentRevisionId && !accepted);
    const recoveredReplacements = useMemo(() => base?.acceptedReplacements ?? (base ? loadProposalReplacements(base) : {}), [base]);
    const edits = useProposalEdits(
        review,
        accepted || stale || state === "streaming",
        recoveredReplacements,
        base?.editorialArtifactId ?? base?.recoveredAt,
        (replacements) => {
            try {
                if (base)
                    saveProposalReplacements(base, replacements);

                return true;
            } catch (error) {
                notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.saveProposalReviewFailed" }) });
                return false;
            }
        }
    );


    return { review, accepted, stale, edits };
}


export type ProposalReviewState = ReturnType<typeof useProposalReviewEdits>;
