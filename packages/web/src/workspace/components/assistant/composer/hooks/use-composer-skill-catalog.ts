import { readRecentSkillIds, saveRecentSkillIds, recentSkillLimit } from "../assistant-composer-storage.js";

import { useCallback, useEffect, useRef, useState } from "react";

import { getSkillPresentation } from "../../../../../i18n/skill-presentation.js";


import type { AssistantComposerOptions } from "../contracts/assistant-composer-options.js";


export function useComposerSkillCatalog(
    {
        authorSkills = [],
        intl,
        selection,
        loadAuthorSkills,
    }: Pick<AssistantComposerOptions, "authorSkills" | "intl" | "selection" | "loadAuthorSkills">,
    { slashRange, slashQuery }: { slashRange?: { start: number; end: number }; slashQuery: string },
) {
    const [showAllSkills, setShowAllSkills] = useState(false);
    const [recentSkillIds, setRecentSkillIds] = useState(readRecentSkillIds);
    const pickerSkills = authorSkills
        .filter((skill) => slashRange !== undefined || skill.reference.source === "built-in")
        .filter((skill) => !selection || (skill.scopes ?? ["article", "selection"]).includes("selection"))
        .map((skill) => getSkillPresentation(skill, intl))
        .filter((skill) => !slashQuery || skill.name.toLocaleLowerCase().includes(slashQuery.toLocaleLowerCase()));
    const recentSkills = [
        ...recentSkillIds.map((id) => pickerSkills.find((skill) => skill.id === id)).filter((skill) => skill !== undefined),
        ...pickerSkills.filter((skill) => !recentSkillIds.includes(skill.id)),
    ].slice(0, recentSkillLimit);
    const availableSkills = slashRange || showAllSkills ? pickerSkills : recentSkills;
    const hasMoreSkills = pickerSkills.length > recentSkillLimit;

    const slashPickerWasOpen = useRef(false);
    useEffect(
        () => {
            if (slashRange && !slashPickerWasOpen.current)
                void loadAuthorSkills?.();

            slashPickerWasOpen.current = slashRange !== undefined;
        },
        [loadAuthorSkills, slashRange]
    );


    const rememberSkill = useCallback(
        (id: string | undefined) => {
            if (!id || authorSkills.find((skill) => skill.reference.id === id)?.reference.source !== "built-in")
                return;

            const next = [id, ...recentSkillIds.filter((item) => item !== id)].slice(0, recentSkillLimit);
            setRecentSkillIds(next);
            saveRecentSkillIds(next);
        },
        [authorSkills, recentSkillIds]
    );

    return { availableSkills, hasMoreSkills, rememberSkill, showAllSkills, setShowAllSkills };
}
