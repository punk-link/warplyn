
import { useMemo, useRef, useState } from "react";


import { type ProposalDecision } from "../editorial-proposal-actions.js";
import { type ProposalBase } from "../contracts/proposal-base.js";
import { type EditorialRequestStatus } from "../contracts/editorial-request-status.js";


export function useProposalStore() {
    const [proposal, setProposal] = useState("");
    const [base, setBase] = useState<ProposalBase>();
    const [decisions, setDecisions] = useState<Record<string, ProposalDecision>>({});
    const [state, setState] = useState<EditorialRequestStatus>("idle");
    const [message, setMessage] = useState("");
    const controller = useRef<AbortController>();
    const restoredArticleIds = useRef(new Set<string>());
    const recoveredDates = useRef(new Map<string, string>());
    const recovery = useMemo(() => ({ articleIds: restoredArticleIds, dates: recoveredDates }), []);

    return {
        values: { proposal, base, decisions, state, message },
        setters: { setProposal, setBase, setDecisions, setState, setMessage },
        controller,
        recovery,
    };
}


export type ProposalStore = ReturnType<typeof useProposalStore>;
