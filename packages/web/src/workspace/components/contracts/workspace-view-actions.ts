

import type { AssistantSelectionSnapshot } from "../../editor/selection/contracts/assistant-selection-snapshot.js";
import type { ArticleFilesState } from "../../state/articles/files/article-files-state.js";


export interface WorkspaceViewActions {
    articleFiles?: ArticleFilesState;
    runFactCheck: () => void;
    runTranslation: (languages: readonly string[]) => void;
    rejectTranslation?: (targetLanguage: string) => Promise<void>;
    onSelectionChange?: (value: AssistantSelectionSnapshot | undefined) => void;
    assistantSelection?: string;
}
