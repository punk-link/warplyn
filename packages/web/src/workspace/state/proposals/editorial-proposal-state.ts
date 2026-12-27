import { useProposalStore, type ProposalStore } from "./hooks/use-proposal-store.js";
import { useTypographyProposalRecovery } from "./recovery/hooks/use-typography-proposal-recovery.js";
import { useProposalReviewEdits, type ProposalReviewState } from "./review/hooks/use-proposal-review-edits.js";
import type { IntlShape } from "react-intl";


import { useIntl } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../application/client.js";
import { useNotifications } from "../../../notifications/NotificationProvider.js";
import type { ArticleWorkspaceState } from "../articles/article-workspace-state.js";
import { useEditorialResults } from "../editorial/editorial-results-state.js";
import { useProposalActions } from "./editorial-proposal-actions.js";
import { useProposalSummaries } from "./summaries/hooks/use-proposal-summaries.js";


export { withFindingFreshness } from "../editorial/editorial-results-state.js";


export function useEditorialProposal(client: EditorialWorkspaceClient, workspace: ArticleWorkspaceState, openWrite: () => void) {
    const intl = useIntl();
    const { notifyError } = useNotifications();
    const store = useProposalStore();
    const { base, decisions } = store.values;
    const { controller, recovery } = store;
    const results = useEditorialResults(client, workspace);
    const recoveringTypography = useTypographyProposalRecovery(client, workspace.selectedArticle, store, results.setStyleReview, intl);
    const view = useProposalReviewEdits(store, workspace.selectedArticle, { intl, notifyError });
    const { review, accepted, stale, edits } = view;
    const summaries = useCurrentProposalSummaries(client, intl, { store, view, selectedArticleId: workspace.selectedArticle?.id, recoveringTypography });
    const actions = useProposalActions(
        {
            client,
            workspace,
            openWrite,
            intl,
            proposal: { base, review, accepted, stale, decisions },
            summaries: { setProposalSummaries: summaries.setProposalSummaries, setProposalSummaryLocale: summaries.setProposalSummaryLocale },
            results,
            recovery,
            controller,
            edits,
        },
        store.setters
    );

    return editorialProposalModel(store, view, summaries, results, actions);
}


export type EditorialProposalState = ReturnType<typeof useEditorialProposal>;


function useCurrentProposalSummaries(
    client: EditorialWorkspaceClient,
    intl: IntlShape,
    context: {
        store: ProposalStore;
        view: ProposalReviewState;
        selectedArticleId?: string;
        recoveringTypography: boolean;
    },
) {
    const { state, base } = context.store.values;
    const { stale, review } = context.view;
    const { selectedArticleId, recoveringTypography } = context;
    const summaries = useProposalSummaries(
        client,
        intl,
        {
            state,
            stale,
            review,
            selectedArticleId: selectedArticleId,
            editorialArtifactId: base?.editorialArtifactId,
            skipModelSummaries: recoveringTypography || base?.typography?.local,
        }
    );


    return summaries;
}


function editorialProposalModel(
    store: ProposalStore,
    view: ProposalReviewState,
    summaries: ReturnType<typeof useProposalSummaries>,
    results: ReturnType<typeof useEditorialResults>,
    actions: ReturnType<typeof useProposalActions>,
) {
    const { proposal, base, decisions, state, message } = store.values;
    const { review, accepted, stale, edits } = view;

    return {
        proposal,
        review,
        edits,
        base,
        accepted,
        proposalStale: stale,
        decisions,
        state,
        message,
        summary: { values: summaries.proposalSummaries, state: summaries.proposalSummaryState },
        factCheck: results.factCheck,
        factCheckRuns: results.factCheckRuns,
        selectedFactCheckRun: results.selectedFactCheckRun,
        selectFactCheckRun: results.selectFactCheckRun,
        factCheckStale: results.factCheckStale,
        factCheckHistorical: results.factCheckHistorical,
        styleReview: results.styleReview,
        styleReviewStale: results.styleReviewStale,
        translation: results.translation,
        translations: results.translations,
        translationStale: results.translationStale,
        ...actions,
    };
}
