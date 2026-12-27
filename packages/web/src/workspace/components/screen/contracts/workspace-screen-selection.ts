


import type { AssistantSelectionSnapshot } from "../../../editor/selection/contracts/assistant-selection-snapshot.js";


import type { AssistantSelectionScope } from "../../../state/assistant/history/assistant-messages-state.js";


export interface WorkspaceScreenSelection {
    assistantSelection: AssistantSelectionScope | undefined;
    onSelectionChange: (snapshot: AssistantSelectionSnapshot | undefined) => void;
    clearAssistantSelection: () => void;
}
