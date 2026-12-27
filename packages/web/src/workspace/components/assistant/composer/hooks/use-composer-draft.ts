import { readDraft, persistComposerDraft } from "../assistant-composer-storage.js";
import { type AssistantCheckpointComposer } from "@skladno/shared";
import { useEffect, useRef, useState } from "react";

import { getSkillPresentation } from "../../../../../i18n/skill-presentation.js";


import type { AssistantComposerSkill } from "../contracts/assistant-composer-skill.js";


import type { AssistantComposerOptions } from "../contracts/assistant-composer-options.js";


export function useComposerDraft(
    {
        articleId,
        intl,
        restoredComposer,
        authorSkills = [],
        clearSelection,
    }: Pick<AssistantComposerOptions, "articleId" | "intl" | "restoredComposer" | "authorSkills" | "clearSelection">
) {
    const [initialDraft] = useState(() => readDraft(articleId));
    const [guidance, setGuidance] = useState(initialDraft?.guidance ?? "");
    const [selectedSkill, setSelectedSkill] = useState<AssistantComposerSkill | undefined>(initialDraft?.selectedSkill);
    const [skillOffset, setSkillOffset] = useState(initialDraft?.skillOffset ?? 0);
    const [caretOffset, setCaretOffset] = useState(initialDraft?.caretOffset ?? 0);
    const [restoredTargetLanguage, setRestoredTargetLanguage] = useState<string>();
    useEffect(
        () => {
            if (!articleId)
                return;

            persistComposerDraft(articleId, { guidance, selectedSkill, skillOffset });
        },
        [articleId, guidance, selectedSkill, skillOffset]
    );
    const restoredCheckpoint = useRef<AssistantCheckpointComposer>();
    useEffect(
        () => {
            if (!restoredComposer || restoredCheckpoint.current === restoredComposer)
                return;

            restoredCheckpoint.current = restoredComposer;
            const skill = authorSkills.find((candidate) => candidate.reference.id === restoredComposer.skillId);
            setGuidance(restoredComposer.text);
            setSelectedSkill(
                restoredComposer.skillId
                    ? { id: restoredComposer.skillId, name: skill ? getSkillPresentation(skill, intl).name : restoredComposer.skillId }
                    : undefined,
            );
            setSkillOffset(restoredComposer.skillOffset ?? 0);
            setCaretOffset(restoredComposer.text.length);
            setRestoredTargetLanguage(restoredComposer.targetLanguage);
            clearSelection?.();
            window.requestAnimationFrame(() => document.querySelector<HTMLElement>("[data-assistant-composer]")?.focus());
        },
        [clearSelection, restoredComposer, authorSkills, intl]
    );

    return {
        value: { guidance, selectedSkill, skillOffset, caretOffset },
        update: { setGuidance, setSelectedSkill, setSkillOffset, setCaretOffset },
        targetLanguage: { restoredTargetLanguage, setRestoredTargetLanguage },
    };
}
