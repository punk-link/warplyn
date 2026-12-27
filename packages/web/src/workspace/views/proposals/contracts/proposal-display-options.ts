export interface ProposalDisplayOptions {
    displayMode: "side-by-side" | "stacked";
    setDisplayMode: (mode: "side-by-side" | "stacked") => void;
    highlightChanges: boolean;
    setHighlightChanges: (update: (current: boolean) => boolean) => void;
}

