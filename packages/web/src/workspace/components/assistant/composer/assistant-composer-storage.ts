import type { AssistantComposerValue } from "./contracts/assistant-composer-value.js";
import type { AssistantComposerSkill } from "./contracts/assistant-composer-skill.js";

const draftKey = (articleId: string) => `skladno-assistant-composer:${articleId}`;

const recentSkillsKey = "skladno-assistant-recent-skills";

export const recentSkillLimit = 5;


export function readRecentSkillIds(): string[] {
    try {
        const stored: unknown = JSON.parse(localStorage.getItem(recentSkillsKey) ?? "[]");
        return Array.isArray(stored)
            ? [...new Set(stored.filter((id): id is string => typeof id === "string"))].slice(0, recentSkillLimit)
            : [];
    } catch {
        return [];
    }
}


export function saveRecentSkillIds(skillIds: string[]) {
    try {
        localStorage.setItem(recentSkillsKey, JSON.stringify(skillIds));
    } catch {
        return;
    }
}


function savedSkill(value: unknown): AssistantComposerSkill | undefined {
    if (
        typeof value !== "object" ||
        value === null ||
        !("id" in value) ||
        typeof value.id !== "string" ||
        !("name" in value) ||
        typeof value.name !== "string"
    )
        return undefined;

    return { id: value.id, name: value.name };
}


export function readDraft(articleId?: string): AssistantComposerValue | undefined {
    if (!articleId)
        return undefined;

    try {
        const stored: unknown = JSON.parse(localStorage.getItem(draftKey(articleId)) ?? "null");
        if (
            typeof stored !== "object" ||
            stored === null ||
            !("guidance" in stored) ||
            typeof stored.guidance !== "string"
        )
            return undefined;

        const selectedSkill = "selectedSkill" in stored ? savedSkill(stored.selectedSkill) : undefined;
        const skillOffset =
            "skillOffset" in stored &&
            typeof stored.skillOffset === "number" &&
            Number.isInteger(stored.skillOffset) &&
            stored.skillOffset >= 0 &&
            stored.skillOffset <= stored.guidance.length
                ? stored.skillOffset
                : 0;

        return { guidance: stored.guidance, selectedSkill, skillOffset, caretOffset: stored.guidance.length };
    } catch {
        return undefined;
    }
}


export function persistComposerDraft(
    articleId: string,
    draft: Pick<AssistantComposerValue, "guidance" | "selectedSkill" | "skillOffset">,
): void {
    if (draft.guidance || draft.selectedSkill)
        localStorage.setItem(draftKey(articleId), JSON.stringify(draft));
    else
        localStorage.removeItem(draftKey(articleId));
}
