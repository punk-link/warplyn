import type { ProposalChangeSummary, TextProposal } from "@skladno/shared";
import { useEffect, useState } from "react";
import type { IntlShape } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../../../application/client.js";
import type { EditorialRequestStatus } from "../../contracts/editorial-request-status.js";


export function useProposalSummaries(
    client: EditorialWorkspaceClient,
    intl: IntlShape,
    {
        state,
        stale,
        review,
        selectedArticleId,
        editorialArtifactId,
        skipModelSummaries,
    }: {
        state: EditorialRequestStatus;
        stale: boolean;
        review: TextProposal | undefined;
        selectedArticleId: string | undefined;
        editorialArtifactId: string | undefined;
        skipModelSummaries?: boolean;
    },
) {
    const [proposalSummaries, setProposalSummaries] = useState<Record<string, string>>({});
    const [proposalSummaryState, setProposalSummaryState] = useState<"idle" | "loading" | "unavailable">("idle");
    const [proposalSummaryLocale, setProposalSummaryLocale] = useState<string>();

    useEffect(
        () => {
            if (
                skipModelSummaries ||
            state !== "idle" ||
            stale ||
            !review ||
            !selectedArticleId ||
            !editorialArtifactId ||
            review.changes.length === 0
            ) {
                setProposalSummaries({});
                setProposalSummaryState("idle");
                return;
            }

            if (proposalSummaryLocale === intl.locale)
                return;

            const controller = new AbortController();
            setProposalSummaryState("loading");
            void client
                .summarizeProposal(selectedArticleId, { editorialArtifactId, interfaceLocale: intl.locale, changes: review.changes })
                .then(
                    (summaries: ProposalChangeSummary[]) => {
                        if (controller.signal.aborted)
                            return;

                        setProposalSummaries(Object.fromEntries(summaries.map((summary) => [summary.changeId, summary.summary])));
                        setProposalSummaryLocale(intl.locale);
                        setProposalSummaryState(summaries.length > 0 ? "idle" : "unavailable");
                    }
                )
                .catch(
                    () => {
                        if (!controller.signal.aborted)
                            setProposalSummaryState("unavailable");
                    }
                );

            return () => controller.abort();
        },
        [client, editorialArtifactId, intl.locale, proposalSummaryLocale, review, selectedArticleId, stale, state, skipModelSummaries]
    );

    return { proposalSummaries, proposalSummaryState, setProposalSummaries, setProposalSummaryLocale };
}
