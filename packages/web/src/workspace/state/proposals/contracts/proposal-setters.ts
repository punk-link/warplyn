import { type Dispatch, type SetStateAction } from "react";
import { type ProposalBase } from "./proposal-base.js";
import { type EditorialRequestStatus } from "./editorial-request-status.js";
import type { ProposalDecision } from "../review/contracts/proposal-decision.js";


export interface ProposalSetters {
    setProposal: Dispatch<SetStateAction<string>>;
    setBase: Dispatch<SetStateAction<ProposalBase | undefined>>;
    setDecisions: Dispatch<SetStateAction<Record<string, ProposalDecision>>>;
    setState: Dispatch<SetStateAction<EditorialRequestStatus>>;
    setMessage: Dispatch<SetStateAction<string>>;
}
