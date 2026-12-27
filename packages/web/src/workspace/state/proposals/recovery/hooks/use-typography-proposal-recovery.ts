import { type ProposalStore } from "../../hooks/use-proposal-store.js";

import type { IntlShape } from "react-intl";
import { createTextProposal, parseProposalReplacements } from "@skladno/shared";
import { useEffect, useRef, useState } from "react";

import type { EditorialWorkspaceClient } from "../../../../../application/client.js";

import type { ArticleWorkspaceState } from "../../../articles/article-workspace-state.js";
import { useEditorialResults } from "../../../editorial/editorial-results-state.js";


import { restoredRevisionAcceptance } from "../proposal-acceptance-recovery.js";
import { loadProposalDecisions } from "../../review/proposal-decision-storage.js";

import { canRecoverProposal } from "../proposal-recovery.js";


export function useTypographyProposalRecovery(
    client: EditorialWorkspaceClient,
    article: ArticleWorkspaceState["selectedArticle"],
    store: ProposalStore,
    setStyleReview: ReturnType<typeof useEditorialResults>["setStyleReview"],
    intl: IntlShape,
) {
    const { base } = store.values;
    const { setBase, setDecisions, setProposal, setMessage } = store.setters;
    const { recovery } = store;
    const { articleIds: restoredArticleIds, dates: recoveredDates } = recovery;
    const [recoveringTypography, setRecoveringTypography] = useState(false);
    const articleId = article?.id;
    const activeBase = useRef(base);
    activeBase.current = base;
    const activeArticle = useRef(article);
    activeArticle.current = article;

    useEffect(
        () => {
            let active = true;
            if (!articleId || !client.getTypographyReview)
                return;

            setRecoveringTypography(true);

            void client.getTypographyReview(articleId).then(
                (result) => {
                    if (!active || !result)
                        return;

                    const current = activeBase.current;
                    if (current?.editorialArtifactId === result.editorialArtifactId) {
                        setBase({ ...current, typography: result.styleReview.typography });
                        setStyleReview(articleId, result.baseRevisionId, result.styleReview);
                        return;
                    }

                    if (!canRecoverProposal(articleId, result.createdAt, current, recovery))
                        return;

                    restoredArticleIds.current.add(articleId);
                    recoveredDates.current.set(articleId, result.createdAt);

                    const recovered = typographyProposalState(articleId, result, activeArticle.current);
                    setBase(recovered.base);
                    setDecisions(recovered.decisions);
                    setProposal(result.proposal);
                    setStyleReview(articleId, result.baseRevisionId, result.styleReview);
                }
            ).catch(
                () => {
                    if (active)
                        setMessage(intl.formatMessage({ id: "typography.checkFailed" }));
                }
            ).finally(
                () => {
                    if (active)
                        setRecoveringTypography(false);
                }
            );

            return () => {
                active = false;
            };
        },
        [articleId, client, setStyleReview, intl, recovery, recoveredDates, restoredArticleIds,
            setBase, setDecisions, setMessage, setProposal]
    );


    return recoveringTypography;
}


function typographyProposalState(
    articleId: string,
    result: NonNullable<Awaited<ReturnType<NonNullable<EditorialWorkspaceClient["getTypographyReview"]>>>>,
    article: ArticleWorkspaceState["selectedArticle"],
) {
    const acceptance = article && restoredRevisionAcceptance(article, result, createTextProposal(result.baseContent, result.proposal));
    const recoveredBase = {
        articleId,
        content: result.baseContent,
        revisionId: result.baseRevisionId,
        editorialArtifactId: result.editorialArtifactId,
        recoveredAt: result.createdAt,
    };
    const base = {
        ...recoveredBase,
        typography: result.styleReview.typography,
        ...(acceptance
            ? {
                accepted: true as const,
                acceptedReplacements: parseProposalReplacements(article.currentRevision.provenance.proposalReplacements),
            }
            : {}),
    };

    return { base, decisions: acceptance ?? loadProposalDecisions(recoveredBase) };
}
