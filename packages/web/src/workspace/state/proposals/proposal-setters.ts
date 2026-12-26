import { type Dispatch, type SetStateAction } from "react";
import { type ProposalBase, type ProposalState } from "./editorial-proposal-helpers.js";
import type { ProposalDecision } from "./proposal-decision.js";


export interface ProposalSetters {
    setProposal: Dispatch<SetStateAction<string>>;
    setBase: Dispatch<SetStateAction<ProposalBase | undefined>>;
    setDecisions: Dispatch<SetStateAction<Record<string, ProposalDecision>>>;
    setState: Dispatch<SetStateAction<ProposalState>>;
    setMessage: Dispatch<SetStateAction<string>>;
}
