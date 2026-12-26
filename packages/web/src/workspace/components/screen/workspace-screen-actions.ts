


export interface WorkspaceScreenActions {
    clearNotification: (articleId: string) => void;
    openStyleProfile: () => void;
    createBlank: () => Promise<unknown>;
    runFactCheck: () => void;
    runTranslation: (languages: readonly string[]) => void;
    rejectTranslation: (targetLanguage: string) => Promise<void>;
    openSettings: () => void;
    openModelSettings: () => void;
}
