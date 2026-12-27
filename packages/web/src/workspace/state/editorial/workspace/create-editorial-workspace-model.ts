import type { KeyBindingOverrides } from "@skladno/shared";
import type { KeyBindingDispatcher } from "../../../../key-bindings/dispatcher.js";
import type { useArticleFiles } from "../../articles/files/article-files-state.js";
import type { usePublishing } from "../../publishing/publishing-state.js";
import type { useArticleAttention } from "../../articles/attention/hooks/use-article-attention.js";
import type { useArticleWorkspaceSession } from "./hooks/use-article-workspace-session.js";
import type { useWorkspaceAssistant } from "./hooks/use-workspace-assistant.js";
import type { useWorkspaceActions } from "./hooks/use-workspace-actions.js";


export function createEditorialWorkspaceModel(
    session: ReturnType<typeof useArticleWorkspaceSession>,
    assistant: ReturnType<typeof useWorkspaceAssistant>,
    writing: {
        publishing: ReturnType<typeof usePublishing>;
        articleFiles: ReturnType<typeof useArticleFiles>;
        attention: ReturnType<typeof useArticleAttention>;
    },
    navigation: {
        actions: ReturnType<typeof useWorkspaceActions>;
        rejectTranslation: (targetLanguage: string) => Promise<void>;
        enterStyleProfile: () => void;
        openModelSettings: () => void;
    },
    bindings: { dispatcher: KeyBindingDispatcher; keyBindingOverrides: KeyBindingOverrides }
) {
    return {
        content: {
            layout: session.layout,
            workspace: session.workspace,
            assistant: assistant.assistant,
            editorial: session.editorial,
            revisions: session.revisions,
            publishing: writing.publishing,
            articleFiles: writing.articleFiles,
            generalSettings: session.generalSettings,
            authorSkills: assistant.authorSkills.authorSkills,
            attention: writing.attention.byArticle,
            alternatives: assistant.alternatives,
        },
        corpus: assistant.corpus,
        actions: {
            ...navigation.actions,
            clearNotification: writing.attention.clearNotification,
            rejectTranslation: navigation.rejectTranslation,
            openSettings: navigation.actions.enterSettings,
            openStyleProfile: navigation.enterStyleProfile,
            openModelSettings: navigation.openModelSettings,
        },
        environment: {
            dispatcher: bindings.dispatcher,
            shortcutOverrides: bindings.keyBindingOverrides,
            hasUsableAiConnection: session.hasUsableAiConnection,
            loadAuthorSkills: assistant.authorSkills.loadAuthorSkills,
        },
        selection: assistant.selection,
        markResponseSeen: writing.attention.markSeen,
    };
}
