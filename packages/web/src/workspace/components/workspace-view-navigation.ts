


export interface WorkspaceViewNavigation {
    proposalWarningsDismissed: boolean;
    dismissProposalWarnings: () => void;
    openWrite: () => void;
    openAssistant: () => void;
    selectedTranslationLanguages: Readonly<Record<string, string>>;
    setSelectedTranslationLanguage: (articleId: string, targetLanguage: string) => void;
}
