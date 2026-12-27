import { useElapsedDuration } from "./hooks/use-elapsed-duration.js";
import type { EditorialAssistantLayout } from "./contracts/editorial-assistant-layout.js";
import type { EditorialAssistantActions } from "./contracts/editorial-assistant-actions.js";
import type { EditorialAssistantData } from "./contracts/editorial-assistant-data.js";
import { KEY_BINDING_COMMAND, defaultGeneralSettings, type KeyBindingOverrides } from "@skladno/shared";
import { useCallback, useRef } from "react";
import { useIntl } from "react-intl";

import { getShortcutHint } from "../../key-bindings/shortcut-hint.js";
import { AssistantIcon, ChevronRightIcon, WarningIcon } from "../../ui/icons.js";
import { Button } from "../../ui/primitives.js";

import { AssistantCheckpointDialog } from "./assistant/messages/AssistantCheckpointDialog.js";
import { AssistantComposer } from "./assistant/composer/AssistantComposer.js";
import { AssistantTimeline } from "./assistant/timeline/AssistantTimeline.js";
import { useAssistantComposer } from "./assistant/composer/hooks/use-assistant-composer.js";


export function EditorialAssistantPanel(
    { data, actions, layout, editorNotes }: {
        data: EditorialAssistantData; actions: EditorialAssistantActions; layout: EditorialAssistantLayout;
        editorNotes?: readonly import("@skladno/shared").EditorNote[];
    }
) {
    const { state, checkpointPreview } = data;
    const { shortcutOverrides, openSettings, restoreCheckpoint, closeCheckpoint } = actions;
    const { collapsed, setCollapsed } = layout;
    const intl = useIntl();
    const composerState = usePanelComposer(data, actions, intl);
    const elapsedDuration = useElapsedDuration(state, intl);
    const { openCheckpoint, closeCheckpointAndRestoreFocus } = useCheckpointNavigation(actions);

    if (collapsed)
        return <CollapsedAssistantPanel setCollapsed={setCollapsed} />;

    return <aside data-workspace-panel="editorial-assistant"
        className="flex h-full min-h-0 min-w-0 w-full flex-col bg-assistant-surface"
        aria-label={intl.formatMessage({ id: "assistant.panel" })}>
        <AssistantPanelHeading setCollapsed={setCollapsed} shortcutOverrides={shortcutOverrides} />
        <AssistantConversation
            data={data}
            actions={actions}
            elapsedDuration={elapsedDuration}
            openCheckpoint={openCheckpoint}
            collapsed={collapsed} />
        {data.hasUsableAiConnection === false && (
            <AssistantSetupNotice openSettings={openSettings} />
        )}
        <AssistantComposerSurface
            data={data}
            actions={actions}
            composerState={composerState}
            editorNotes={editorNotes} />
        {checkpointPreview && restoreCheckpoint && closeCheckpoint && (
            <AssistantCheckpointDialog
                preview={checkpointPreview}
                replacingComposer={Boolean(composerState.value.guidance || composerState.value.selectedSkill)}
                close={closeCheckpointAndRestoreFocus}
                restore={restoreCheckpoint} />
        )}
    </aside>;
}


function AssistantComposerSurface(
    {
        data,
        actions,
        composerState,
        editorNotes,
    }: { data: EditorialAssistantData; actions: EditorialAssistantActions } & {
        composerState: ReturnType<typeof useAssistantComposer>;
        editorNotes?: readonly import("@skladno/shared").EditorNote[];
    }
) {
    const { state, selection, editMode } = data;
    const { onCancel, setEditMode, shortcutOverrides, clearSelection } = actions;

    return (
        <AssistantComposer
            editorNotes={editorNotes}
            state={{ state, ...composerState.availability, ...composerState.value, selection, clearSelection, editMode }}
            picker={{ ...composerState.picker, ...composerState.catalog }}
            actions={{ ...composerState.actions, onCancel, shortcutOverrides, setEditMode }}
        />
    );
}


function AssistantConversation(
    {
        data,
        actions,
        elapsedDuration,
        openCheckpoint,
        collapsed,
    }: { data: EditorialAssistantData; actions: EditorialAssistantActions } & {
        elapsedDuration: string;
        openCheckpoint: (id: string) => void;
        collapsed: boolean;
    }
) {
    const {
        state,
        message,
        errorDetails,
        activity,
        factCheckClaims,
        activeRequestId,
        assistantMessages,
        streamedMessage,
        generalSettings = defaultGeneralSettings,
        hasUnavailableAiConnection,
        authorSkills,
    } = data;
    const { onRetry, setClaimSelected, applyEdit, openView, openSkillFolder, openSettings } = actions;

    return <AssistantTimeline
        data={{
            currentRevisionId: data.currentRevisionId,
            hasProposal: data.hasProposal,
            state,
            message,
            errorDetails,
            activity,
            factCheckClaims,
            activeRequestId,
            collapsed,
            assistantMessages,
            streamedMessage,
            generalSettings,
            elapsedDuration,
            hasUnavailableAiConnection,
            authorSkills
        }}
        actions={{ openView, openSkillFolder, onRetry, openSettings, onCheckpoint: openCheckpoint, applyEdit, setClaimSelected }} />;
}


function CollapsedAssistantPanel({ setCollapsed }: { setCollapsed: (collapsed: boolean) => void }) {
    const intl = useIntl();

    return <aside
        data-workspace-panel="editorial-assistant"
        data-focus-area="assistant-chat"
        className="flex h-full min-w-0 w-full flex-col border-l border-border bg-assistant-surface p-1"
        aria-label={intl.formatMessage({ id: "assistant.panel" })}>
        <header className="flex min-h-18 w-full items-center justify-center">
            <Button
                data-focus-area-entry
                className="inline-grid size-9 place-items-center !p-0"
                variant="quiet"
                aria-label={intl.formatMessage({ id: "assistant.expand" })}
                onClick={() => setCollapsed(false)}>
                <AssistantIcon className="size-5 text-brand" />
            </Button>
        </header>
    </aside>;
}


function AssistantPanelHeading({ setCollapsed, shortcutOverrides }: { setCollapsed: (collapsed: boolean) => void; shortcutOverrides?: KeyBindingOverrides }) {
    const intl = useIntl();

    return <header className="flex min-h-18 items-center gap-3 pl-2 pr-5">
        <Button
            className="inline-grid size-9 place-items-center p-1"
            variant="quiet"
            title={getShortcutHint(intl.formatMessage({ id: "assistant.collapse" }), KEY_BINDING_COMMAND.TOGGLE_EDITORIAL_ASSISTANT, shortcutOverrides)}
            aria-label={intl.formatMessage({ id: "assistant.collapse" })}
            onClick={() => setCollapsed(true)}>
            <ChevronRightIcon className="size-3" />
        </Button>
        <AssistantIcon className="size-5 shrink-0 text-brand" />
        <h2 className="text-base font-semibold text-brand">{intl.formatMessage({ id: "assistant.heading" })}</h2>
    </header>;
}


function AssistantSetupNotice({ openSettings }: { openSettings?: () => void }) {
    const intl = useIntl();

    return <div role="status" className="mx-3 my-2 flex shrink-0 items-start gap-2 text-xs text-warning">
        <span className="inline-flex h-[1lh] shrink-0 items-center" aria-hidden="true">
            <WarningIcon className="size-3" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
            <p>{intl.formatMessage({ id: "assistant.setupRequired" })}</p>
            {openSettings && (
                <Button variant="quiet" className="self-end text-xs" onClick={openSettings}>
                    {intl.formatMessage({ id: "workspace.addModelKey" })}
                </Button>
            )}
        </div>
    </div>;
}


function useCheckpointNavigation({ previewCheckpoint, closeCheckpoint }: Pick<EditorialAssistantActions, "previewCheckpoint" | "closeCheckpoint">) {
    const checkpointOrigin = useRef<HTMLElement>();
    const openCheckpoint = useCallback(
        (messageId: string) => {
            checkpointOrigin.current = document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
            return previewCheckpoint?.(messageId);
        },
        [previewCheckpoint]
    );
    const closeCheckpointAndRestoreFocus = useCallback(
        () => {
            closeCheckpoint?.();
            checkpointOrigin.current?.focus();
        },
        [closeCheckpoint]
    );


    return { openCheckpoint, closeCheckpointAndRestoreFocus };
}


function usePanelComposer(data: EditorialAssistantData, actions: EditorialAssistantActions, intl: ReturnType<typeof useIntl>) {
    const { articleId, state, translationLanguages = [], selection, generalSettings = defaultGeneralSettings, restoredComposer, authorSkills } = data;
    const { onRequest, onCancel, loadAuthorSkills, dispatcher, shortcutOverrides, clearSelection } = actions;
    const composerState = useAssistantComposer(
        {
            articleId,
            intl,
            state,
            onRequest,
            onCancel,
            translationLanguages,
            authorSkills,
            loadAuthorSkills,
            dispatcher,
            selection,
            clearSelection,
            assistantSendMode: generalSettings.assistantSendMode,
            shortcutOverrides: shortcutOverrides ?? {},
            restoredComposer,
        }
    );

    return composerState;
}
