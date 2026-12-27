import { type TextProposal } from "@skladno/shared";
import { type Dispatch, type SetStateAction } from "react";
import type { IntlShape } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";
import type { useEditorialResults } from "../../editorial/editorial-results-state.js";
import { type ProposalBase } from "./proposal-base.js";
import type { ProposalDecision } from "../review/contracts/proposal-decision.js";
import type { useProposalEdits } from "../review/proposal-edit-state.js";

export type { ProposalDecision } from "../review/contracts/proposal-decision.js";
export type { ProposalSetters } from "./proposal-setters.js";

export type EditorialResultsState = ReturnType<typeof useEditorialResults>;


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
