import { LexicalComposer } from "@lexical/react/LexicalComposer";
import { ContentEditable } from "@lexical/react/LexicalContentEditable";
import { LexicalErrorBoundary } from "@lexical/react/LexicalErrorBoundary";
import { HistoryPlugin } from "@lexical/react/LexicalHistoryPlugin";
import { RichTextPlugin } from "@lexical/react/LexicalRichTextPlugin";
import type { AssistantEditMode, KeyBindingOverrides } from "@skladno/shared";
import { KEY_BINDING_COMMAND } from "@skladno/shared";
import { useRef, type KeyboardEventHandler, type RefObject } from "react";
import { useIntl } from "react-intl";
import { getShortcutHint } from "../../../../key-bindings/shortcut-hint.js";
import { SwitchIndicator } from "../../../../ui/SwitchIndicator.js";
import { SendIcon, StopIcon } from "../../../../ui/icons.js";
import { IconButton } from "../../../../ui/primitives.js";
import type { AssistantSelectionScope } from "../../../state/assistant/history/assistant-messages-state.js";
import { AssistantQuickActions } from "./AssistantQuickActions.js";
import { SelectionChip } from "./SelectionChip.js";
import { AssistantEditorNotes } from "./AssistantEditorNotes.js";
import { AssistantSkillTagNode } from "./AssistantSkillTagNode.js";
import { type AssistantComposerSkill } from "./contracts/assistant-composer-skill.js";
import { ComposerBridge } from "./plugins/ComposerBridge.js";
import { PickerKeyboard } from "./plugins/PickerKeyboard.js";
import { PlainTextPaste } from "./plugins/PlainTextPaste.js";
import { type AssistantComposerValue } from "./contracts/assistant-composer-value.js";
import { type AssistantSkillPickerControls } from "./contracts/assistant-skill-picker-controls.js";




type AssistantComposerProps = AssistantSkillPickerControls & {
    state: "idle" | "streaming" | "error";
    canSend: boolean;
    guidance: string;
    selectedSkill?: AssistantComposerSkill;
    skillOffset: number;
    caretOffset: number;
    selection?: AssistantSelectionScope;
    clearSelection?: () => void;
    incompatibleSelectionSkill: boolean;
    editMode?: AssistantEditMode;
    setActiveSkillIndex: (value: number) => void;
    send: () => void;
    onCancel: () => void;
    onChange: (value: AssistantComposerValue) => void;
    onKeyDown: KeyboardEventHandler<HTMLDivElement>;
    shortcutOverrides?: KeyBindingOverrides;
};


interface AssistantComposerState {
    state: AssistantComposerProps["state"];
    canSend: boolean;
    guidance: string;
    selectedSkill?: AssistantComposerSkill;
    skillOffset: number;
    caretOffset: number;
    selection?: AssistantSelectionScope;
    clearSelection?: () => void;
    incompatibleSelectionSkill: boolean;
    editMode?: AssistantEditMode;
}


interface AssistantComposerActions {
    send: () => void;
    onCancel: () => void;
    onChange: (value: AssistantComposerValue) => void;
    onKeyDown: KeyboardEventHandler<HTMLDivElement>;
    shortcutOverrides?: KeyBindingOverrides;
    setEditMode?: (mode: AssistantEditMode) => Promise<void>;
}


function AssistantEditModeControl(
    {
        mode,
        disabled,
        setMode,
    }: {
        mode?: AssistantEditMode;
        disabled: boolean;
        setMode?: (mode: AssistantEditMode) => Promise<void>;
    }
) {
    const intl = useIntl();
    const label = intl.formatMessage({ id: "assistant.editMode.direct" });
    const checked = mode === "direct";

    return <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={!mode || disabled || !setMode}
        onClick={() => void setMode?.(checked ? "review" : "direct")}
        className={("group inline-flex min-h-9 appearance-none items-center gap-2 border-0 bg-transparent px-0 py-1 text-xs font-semibold " +
        `${checked ? "text-brand" : "text-muted"} hover:text-brand focus:outline-none focus-visible:ring-2 ` +
        "focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55")}>
        <SwitchIndicator checked={checked} />
        <span>{label}</span>
    </button>;
}


export function AssistantComposer(
    { state, picker, actions, editorNotes = [] }: {
        state: AssistantComposerState;
        picker: Parameters<typeof AssistantQuickActions>[0]["picker"];
        actions: AssistantComposerActions;
        editorNotes?: readonly import("@skladno/shared").EditorNote[];
    }
) {
    const { selection, clearSelection, incompatibleSelectionSkill } = state;
    const intl = useIntl();
    const composer = useRef<HTMLDivElement>(null);

    return <footer data-focus-area="assistant-composer" data-focus-area-native-tab className="shrink-0 px-4 pt-2 pb-3">
        <AssistantEditorNotes notes={editorNotes} />
        {incompatibleSelectionSkill && <p className="mb-2 text-xs text-muted" role="status">{intl.formatMessage({ id: "assistant.selectionSkillUnavailable" })}</p>}
        <div className="flex min-h-25 flex-col rounded-control border border-border bg-assistant-surface px-2 py-1" onClick={(event) => {
            if (event.target instanceof Element && !event.target.closest("button, select, label, [contenteditable]"))
                composer.current?.focus();
        }}>
            <div className="min-h-11 flex-1">
                <SelectionChip selection={selection} clearSelection={() => {
                    clearSelection?.();
                    composer.current?.focus();
                }} />
                <ComposerTextEditor
                    state={state}
                    picker={picker}
                    actions={actions}
                    composer={composer} />
            </div>
            <ComposerSubmissionControls
                state={state}
                picker={picker}
                actions={actions}
                composer={composer} />
        </div>
    </footer>;
}


function ComposerTextEditor(
    {
        state,
        picker,
        actions,
        composer,
    }: {
        state: AssistantComposerState;
        picker: Parameters<typeof AssistantQuickActions>[0]["picker"];
        actions: AssistantComposerActions;
        composer: RefObject<HTMLDivElement>;
    }
) {
    const intl = useIntl();
    const { guidance, selectedSkill, skillOffset, caretOffset } = state;
    const { quickActionsOpen, availableSkills, activeSkillIndex, setQuickActionsOpen, selectSkill, focusQuickAction } = picker;
    const { onChange, onKeyDown } = actions;
    const value: AssistantComposerValue = { guidance, selectedSkill, skillOffset, caretOffset };
    const activeSkill = availableSkills[activeSkillIndex];

    return <LexicalComposer initialConfig={{ namespace: "skladno-assistant-composer", nodes: [AssistantSkillTagNode], onError: () => undefined }}>
        <RichTextPlugin contentEditable={<ContentEditable
            ref={composer}
            data-focus-area-entry
            data-assistant-composer
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={quickActionsOpen}
            aria-activedescendant={quickActionsOpen && activeSkill ? `assistant-skill-option-${activeSkill.id}` : undefined}
            aria-multiline="true"
            aria-label={intl.formatMessage({ id: "assistant.guidance" })}
            aria-controls={quickActionsOpen ? "assistant-skill-picker" : undefined}
            className={("min-h-11 whitespace-pre-wrap text-sm leading-5 text-ink outline-none focus-visible:outline focus-visible:outline-brand " +
                        "empty:before:content-[attr(data-placeholder)] empty:before:text-muted")}
            data-placeholder={!guidance && !selectedSkill ? intl.formatMessage({ id: "assistant.guidancePlaceholder" }) : undefined}
            onKeyDown={onKeyDown} />} placeholder={null} ErrorBoundary={LexicalErrorBoundary} />
        <HistoryPlugin />
        <ComposerBridge value={value} onChange={onChange} />
        <PlainTextPaste />
        <PickerKeyboard
            quickActionsOpen={quickActionsOpen}
            availableSkills={availableSkills}
            activeSkillIndex={activeSkillIndex}
            setQuickActionsOpen={setQuickActionsOpen}
            selectSkill={selectSkill}
            focusQuickAction={focusQuickAction} />
    </LexicalComposer>;
}


function ComposerSubmissionControls(
    {
        state,
        picker,
        actions,
        composer,
    }: {
        state: AssistantComposerState;
        picker: Parameters<typeof AssistantQuickActions>[0]["picker"];
        actions: AssistantComposerActions;
        composer: RefObject<HTMLDivElement>;
    }
) {
    const intl = useIntl();
    const { state: requestState, canSend, editMode } = state;
    const { send, onCancel, shortcutOverrides, setEditMode } = actions;

    return <div data-assistant-composer-actions className="flex shrink-0 items-end justify-between gap-2">
        <AssistantEditModeControl mode={editMode} disabled={requestState === "streaming"} setMode={setEditMode} />
        {requestState === "streaming"
            ? (
                <IconButton
                    variant="danger"
                    title={getShortcutHint(intl.formatMessage({ id: "assistant.stop" }), KEY_BINDING_COMMAND.STOP_EDITORIAL_REQUEST, shortcutOverrides)}
                    label={intl.formatMessage({ id: "assistant.stop" })}
                    onClick={onCancel}>
                    <StopIcon className="size-4" />
                </IconButton>
            )
            : (
                <div className="flex">
                    <IconButton
                        className="rounded-r-none"
                        variant="quiet"
                        title={getShortcutHint(
                            intl.formatMessage({ id: "assistant.send" }),
                            KEY_BINDING_COMMAND.SEND_EDITORIAL_REQUEST,
                            shortcutOverrides
                        )}
                        label={intl.formatMessage({ id: "assistant.send" })}
                        disabled={!canSend}
                        onClick={send}>
                        <SendIcon className="size-4" />
                    </IconButton>
                    <AssistantQuickActions context={{ state: requestState, composer }} picker={picker} />
                </div>
            )}
    </div>;
}
