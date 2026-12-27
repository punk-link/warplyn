import {
    type AssistantCapabilityActivity,
    type AssistantCheckpointComposer,
    type AssistantCheckpointPreview,
    type AssistantEditMode,
    type AssistantMessage,
    type AssistantSkillSummary,
    type FactCheckClaimPreview,
    type GeneralSettings,
} from "@skladno/shared";


import type { AssistantSelectionScope, StreamedAssistantMessage } from "../../state/assistant/history/assistant-messages-state.js";


export interface EditorialAssistantData {
    articleId?: string;
    currentRevisionId?: string;
    hasProposal?: boolean;
    state: "idle" | "streaming" | "error";
    message: string;
    errorDetails?: string;
    activity?: AssistantCapabilityActivity;
    factCheckClaims?: FactCheckClaimPreview[];
    activeRequestId?: string;
    translationLanguages?: readonly string[];
    assistantMessages?: AssistantMessage[];
    streamedMessage?: StreamedAssistantMessage;
    selection?: AssistantSelectionScope;
    generalSettings?: GeneralSettings;
    editMode?: AssistantEditMode;
    hasUnavailableAiConnection?: boolean;
    hasUsableAiConnection?: boolean;
    checkpointPreview?: AssistantCheckpointPreview;
    restoredComposer?: AssistantCheckpointComposer;
    authorSkills?: readonly AssistantSkillSummary[];
}
