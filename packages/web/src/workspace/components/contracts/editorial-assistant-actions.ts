import { type AssistantCheckpointDraftMode, type AssistantEditMode, type KeyBindingOverrides } from "@skladno/shared";


import type { KeyBindingDispatcher } from "../../../key-bindings/dispatcher.js";


interface AssistantCheckpointActions {
    previewCheckpoint?: (messageId: string) => Promise<void>;
    restoreCheckpoint?: (mode?: AssistantCheckpointDraftMode) => Promise<unknown>;
    closeCheckpoint?: () => void;
}


export interface EditorialAssistantActions extends AssistantCheckpointActions {
    onRequest: (authorMessage: string, skillId?: string, language?: string | readonly string[], skillOffset?: number) => Promise<void>;
    loadAuthorSkills?: () => Promise<void>;
    onCancel: () => void;
    setClaimSelected?: (claim: string, selected: boolean) => Promise<void>;
    onRetry?: (requestId: string) => void;
    setEditMode?: (mode: AssistantEditMode) => Promise<void>;
    applyEdit?: (messageId: string) => Promise<void>;
    dispatcher?: KeyBindingDispatcher;
    shortcutOverrides?: KeyBindingOverrides;
    openView?: (view: "proposal" | "fact-check" | "style-profile" | "translations") => void;
    openSkillFolder?: (requestId: string) => void;
    clearSelection?: () => void;
    openSettings?: () => void;
}
