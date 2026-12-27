import type { IntlShape } from "react-intl";
import { useComposerDraft } from "./use-composer-draft.js";
import { useComposerSkillCatalog } from "./use-composer-skill-catalog.js";
import type { AssistantComposerOptions } from "../contracts/assistant-composer-options.js";

import { KEY_BINDING_COMMAND } from "@skladno/shared";
import { useCallback, useEffect, useState, type KeyboardEventHandler } from "react";


import { useEditorSkillPreparation } from "../../../../editor/selection/hooks/use-editor-skill-preparation.js";

import type { AssistantComposerValue } from "../contracts/assistant-composer-value.js";
import type { AssistantComposerSkill } from "../contracts/assistant-composer-skill.js";
import { handleComposerKeyDown } from "../assistant-composer-keyboard.js";
import { useImmediateSkillSend } from "./use-immediate-skill-send.js";


function getSlashQueryAt(guidance: string, caretOffset: number): { start: number; query: string } | undefined {
    const start = guidance.lastIndexOf("/", caretOffset - 1);
    const characterWhitespacePattern = /\s/;
    if (start < 0 || (start > 0 && !characterWhitespacePattern.test(guidance[start - 1] ?? "")))
        return undefined;

    const query = guidance.slice(start + 1, caretOffset);
    const queryWhitespacePattern = /\s/;

    return queryWhitespacePattern.test(query) ? undefined : { start, query };
}


export function useAssistantComposer(
    {
        articleId,
        intl,
        state,
        onRequest,
        onCancel,
        translationLanguages,
        authorSkills = [],
        loadAuthorSkills,
        dispatcher,
        selection,
        clearSelection,
        assistantSendMode,
        shortcutOverrides,
        restoredComposer,
    }: AssistantComposerOptions
) {
    const draft = useComposerDraft({ articleId, intl, restoredComposer, authorSkills, clearSelection });
    const { guidance, selectedSkill, skillOffset } = draft.value;
    const { setGuidance, setSelectedSkill } = draft.update;
    const { restoredTargetLanguage, setRestoredTargetLanguage } = draft.targetLanguage;
    const picker = useSlashSkillPicker();
    const {
        state: { quickActionsOpen, slashRange, slashQuery, activeSkillIndex },
        update: { setQuickActionsOpen, setActiveSkillIndex },
    } = picker;
    const { isTranslation, incompatibleSelectionSkill, canSend } = composerAvailability({ authorSkills, state, selection, translationLanguages }, draft.value);
    const { availableSkills, hasMoreSkills, rememberSkill, showAllSkills, setShowAllSkills } = useComposerSkillCatalog(
        { authorSkills, intl, selection, loadAuthorSkills },
        { slashRange, slashQuery }
    );


    function focusQuickAction(index: number) {
        if (!availableSkills.length)
            return;

        const nextIndex = (index + availableSkills.length) % availableSkills.length;
        setActiveSkillIndex(nextIndex);
        document.querySelectorAll<HTMLButtonElement>("[data-assistant-skill]")[nextIndex]?.focus();
    }


    const { immediateSend, setImmediateSend, selectSkill } = useComposerSkillSelection(draft, picker, intl);

    const send = useCallback(
        () => {
            if (!canSend)
                return;

            const authorMessage = guidance.trim();
            const leadingWhitespace = guidance.length - guidance.trimStart().length;
            const requestSkill = selectedSkill?.id;
            const selectedSkillOffset = requestSkill ? Math.max(0, skillOffset - leadingWhitespace) : undefined;

            rememberSkill(requestSkill);

            setGuidance("");
            setSelectedSkill(undefined);
            clearSelection?.();
            void onRequest(authorMessage, requestSkill, isTranslation ? restoredTargetLanguage ?? translationLanguages : undefined, selectedSkillOffset);
            setRestoredTargetLanguage(undefined);
        },
        [canSend, clearSelection, guidance, isTranslation, onRequest, rememberSkill, restoredTargetLanguage,
            selectedSkill, setGuidance, setSelectedSkill, setRestoredTargetLanguage, skillOffset, translationLanguages]
    );

    useImmediateSkillSend(immediateSend, setImmediateSend, send);

    const onChange = useComposerDraftChanges(draft, picker);

    const onKeyDown = useComposerKeyboard(
        { dispatcher, onCancel, assistantSendMode, shortcutOverrides },
        { availableSkills, picker, selectSkill, focusQuickAction },
        send,
    );

    return {
        value: draft.value,
        availability: { canSend, incompatibleSelectionSkill },
        catalog: { availableSkills, hasMoreSkills, showAllSkills, setShowAllSkills, searchingSkills: slashRange !== undefined },
        picker: { quickActionsOpen, activeSkillIndex, setQuickActionsOpen, setActiveSkillIndex, selectSkill, focusQuickAction },
        actions: { send, onChange, onKeyDown },
    };
}


function useSlashSkillPicker() {
    const [quickActionsOpen, setQuickActionsOpen] = useState(false);
    const [slashRange, setSlashRange] = useState<{ start: number; end: number }>();
    const [slashQuery, setSlashQuery] = useState("");
    const [activeSkillIndex, setActiveSkillIndex] = useState(0);

    return {
        state: { quickActionsOpen, slashRange, slashQuery, activeSkillIndex },
        update: { setQuickActionsOpen, setSlashRange, setSlashQuery, setActiveSkillIndex },
    };
}


function composerAvailability(
    {
        authorSkills,
        state,
        selection,
        translationLanguages,
    }: Pick<AssistantComposerOptions, "authorSkills" | "state" | "selection" | "translationLanguages"> & {
        authorSkills: NonNullable<AssistantComposerOptions["authorSkills"]>;
    },
    { guidance, selectedSkill }: Pick<ReturnType<typeof useComposerDraft>["value"], "guidance" | "selectedSkill">,
) {
    const selectedDefinition = authorSkills.find((skill) => skill.reference.id === selectedSkill?.id);
    const isTranslation = selectedDefinition?.execution?.capability === "translate";
    const incompatibleSelectionSkill = Boolean(
        selection && selectedDefinition && !(selectedDefinition.scopes ?? ["article", "selection"]).includes("selection"),
    );
    const canSend =
        state !== "streaming" &&
        Boolean(guidance.trim() || selectedSkill) &&
        (!isTranslation || translationLanguages.length > 0) &&
        !incompatibleSelectionSkill;

    return { isTranslation, incompatibleSelectionSkill, canSend };
}


function useComposerKeyboard(
    {
        dispatcher,
        onCancel,
        assistantSendMode,
        shortcutOverrides,
    }: Pick<AssistantComposerOptions, "dispatcher" | "onCancel" | "assistantSendMode" | "shortcutOverrides">,
    {
        availableSkills,
        picker,
        selectSkill,
        focusQuickAction,
    }: {
        availableSkills: AssistantComposerSkill[];
        picker: ReturnType<typeof useSlashSkillPicker>;
        selectSkill: Parameters<typeof handleComposerKeyDown>[1]["selectSkill"];
        focusQuickAction: (index: number) => void;
    },
    send: () => void,
) {
    const { state: { quickActionsOpen, activeSkillIndex }, update: { setQuickActionsOpen } } = picker;
    useEffect(
        () => {
            const unregisterSend = dispatcher?.register(KEY_BINDING_COMMAND.SEND_EDITORIAL_REQUEST, send);
            const unregisterStop = dispatcher?.register(KEY_BINDING_COMMAND.STOP_EDITORIAL_REQUEST, onCancel);
            return () => {
                unregisterSend?.();
                unregisterStop?.();
            };
        },
        [dispatcher, onCancel, send]
    );

    const onKeyDown: KeyboardEventHandler<HTMLDivElement> = (event) => handleComposerKeyDown(
        event,
        {
            quickActionsOpen,
            selectedPickerSkill: availableSkills[activeSkillIndex],
            selectSkill,
            assistantSendMode,
            shortcutOverrides,
            send,
            activeSkillIndex,
            focusQuickAction,
            setQuickActionsOpen,
        }
    );

    return onKeyDown;
}


function useComposerSkillSelection(draft: ReturnType<typeof useComposerDraft>, picker: ReturnType<typeof useSlashSkillPicker>, intl: IntlShape) {
    const { guidance, selectedSkill, skillOffset, caretOffset } = draft.value;
    const { setGuidance, setSelectedSkill, setSkillOffset, setCaretOffset } = draft.update;
    const { setRestoredTargetLanguage } = draft.targetLanguage;
    const { state: { slashRange }, update: { setQuickActionsOpen, setSlashRange, setSlashQuery } } = picker;
    const [immediateSend, setImmediateSend] = useState(false);
    const selectSkill = useCallback(
        (skill: AssistantComposerSkill, immediate = false) => {
            const insertionOffset = selectedSkill ? skillOffset : slashRange?.start ?? caretOffset;
            const guidanceWithoutSlash = slashRange
                ? `${guidance.slice(0, slashRange.start)}${guidance.slice(slashRange.end)}`
                : guidance;
            const whitespacePattern = /\s/;
            const needsTrailingSpace = insertionOffset === guidanceWithoutSlash.length || !whitespacePattern.test(guidanceWithoutSlash[insertionOffset] ?? "");
            const nextGuidance = needsTrailingSpace
                ? `${guidanceWithoutSlash.slice(0, insertionOffset)} ${guidanceWithoutSlash.slice(insertionOffset)}`
                : guidanceWithoutSlash;
            setQuickActionsOpen(false);
            setSelectedSkill({ id: skill.id, name: skill.name, source: skill.source });
            setRestoredTargetLanguage(undefined);
            setSkillOffset(insertionOffset);
            setCaretOffset(insertionOffset + (needsTrailingSpace ? 1 : 0));
            setSlashRange(undefined);
            setSlashQuery("");
            setGuidance(nextGuidance);
            setImmediateSend(immediate);
        },
        [caretOffset, guidance, selectedSkill, setCaretOffset, setGuidance, setSelectedSkill,
            setSkillOffset, setRestoredTargetLanguage, setQuickActionsOpen, setSlashQuery, setSlashRange, skillOffset, slashRange]
    );

    useEditorSkillPreparation(intl, selectSkill);

    return { immediateSend, setImmediateSend, selectSkill };
}


function useComposerDraftChanges(draft: ReturnType<typeof useComposerDraft>, picker: ReturnType<typeof useSlashSkillPicker>) {
    const { setGuidance, setSelectedSkill, setSkillOffset, setCaretOffset } = draft.update;
    const { state: { slashRange }, update: { setQuickActionsOpen, setActiveSkillIndex, setSlashRange, setSlashQuery } } = picker;
    const onChange = useCallback(
        (value: AssistantComposerValue) => {
            setGuidance(value.guidance);
            setSelectedSkill(value.selectedSkill);
            setSkillOffset(value.skillOffset);
            setCaretOffset(value.caretOffset);
            const slash = getSlashQueryAt(value.guidance, value.caretOffset);
            if (slash) {
                setQuickActionsOpen(true);
                setActiveSkillIndex(0);
                setSlashRange({ start: slash.start, end: value.caretOffset });
                setSlashQuery(slash.query);
            } else if (slashRange) {
                setQuickActionsOpen(false);
                setSlashRange(undefined);
                setSlashQuery("");
            }
        },
        [setGuidance, setSelectedSkill, setSkillOffset, setCaretOffset, setActiveSkillIndex,
            setQuickActionsOpen, setSlashQuery, setSlashRange, slashRange]
    );

    return onChange;
}
