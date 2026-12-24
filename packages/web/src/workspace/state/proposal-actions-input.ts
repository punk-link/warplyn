import { type Dispatch, type SetStateAction } from "react";
import type { IntlShape } from "react-intl";
import { type TextProposal } from "@skladno/shared";
import type { EditorialWorkspaceClient } from "../../application/client.js";
import type { ArticleWorkspaceState } from "./article-workspace-state.js";
import { type ProposalBase, type ProposalState } from "./editorial-proposal-helpers.js";
import type { useEditorialResults } from "./editorial-results-state.js";
import type { useProposalEdits } from "./proposal-edit-state.js";

export type EditorialResultsState = ReturnType<typeof useEditorialResults>;

export type ProposalDecision = "pending" | "accepted" | "rejected";


export interface ProposalSetters {
    setProposal: Dispatch<SetStateAction<string>>;
    setBase: Dispatch<SetStateAction<ProposalBase | undefined>>;
    setDecisions: Dispatch<SetStateAction<Record<string, ProposalDecision>>>;
    setState: Dispatch<SetStateAction<ProposalState>>;
    setMessage: Dispatch<SetStateAction<string>>;
}


export interface ProposalActionsInput {
    client: EditorialWorkspaceClient;
    workspace: ArticleWorkspaceState;
    openWrite: () => void;
    intl: IntlShape;
    proposal: {
        base: ProposalBase | undefined;
        review: TextProposal | undefined;
        accepted: boolean;
        stale: boolean;
        decisions: Record<string, ProposalDecision>;
    };
    summaries: {
        setProposalSummaries: Dispatch<SetStateAction<Record<string, string>>>;
        setProposalSummaryLocale: Dispatch<SetStateAction<string | undefined>>;
    };
    results: Pick<EditorialResultsState,
        "applyResult" | "loadFactChecks" | "resolveFactCheck" | "createTranslation" | "rejectTranslation"
        | "setFactCheck" | "setStyleReview" | "retainTranslation" | "replaceTranslations">;
    recovery: { articleIds: { current: Set<string> }; dates: { current: Map<string, string> } };
    controller: { current: AbortController | undefined };
    edits: ReturnType<typeof useProposalEdits>;
}
