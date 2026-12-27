export interface ProposalReviewNavigation {
    autoScroll: boolean;
    setAutoScroll: (enabled: boolean) => void;
    moveChange: (direction: -1 | 1) => void;
    openWrite: () => void;
    openAssistant: () => void;
}

