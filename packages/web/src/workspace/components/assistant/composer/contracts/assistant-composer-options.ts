
import { type AssistantCheckpointComposer, type AssistantSkillSummary, type GeneralSettings, type KeyBindingOverrides } from "@skladno/shared";

import { type IntlShape } from "react-intl";

import { type KeyBindingDispatcher } from "../../../../../key-bindings/dispatcher.js";

import type { AssistantSelectionScope } from "../../../../state/assistant/history/assistant-messages-state.js";


export interface AssistantComposerOptions {
    articleId?: string;
    intl: IntlShape;
    state: "idle" | "streaming" | "error";
    onRequest: (authorMessage: string, skillId?: string, language?: string | readonly string[], skillOffset?: number) => Promise<void>;
    onCancel: () => void;
    translationLanguages: readonly string[];
    authorSkills?: readonly AssistantSkillSummary[];
    loadAuthorSkills?: () => Promise<void>;
    dispatcher?: KeyBindingDispatcher;
    selection?: AssistantSelectionScope;
    clearSelection?: () => void;
    assistantSendMode: GeneralSettings["assistantSendMode"];
    shortcutOverrides: KeyBindingOverrides;
    restoredComposer?: AssistantCheckpointComposer;
}
