import { useCallback } from "react";
import type { AssistantComposerOptions } from "../contracts/assistant-composer-options.js";
import type { useComposerDraft } from "./use-composer-draft.js";
import type { useComposerSkillCatalog } from "./use-composer-skill-catalog.js";


interface ComposerSendBehavior {
    canSend: boolean;
    isTranslation: boolean;
    rememberSkill: ReturnType<typeof useComposerSkillCatalog>["rememberSkill"];
}


export function useComposerSend(
    { onRequest, clearSelection, translationLanguages }: Pick<AssistantComposerOptions, "onRequest" | "clearSelection" | "translationLanguages">,
    draft: ReturnType<typeof useComposerDraft>,
    { canSend, isTranslation, rememberSkill }: ComposerSendBehavior
) {
    const { guidance, selectedSkill, skillOffset } = draft.value;
    const { setGuidance, setSelectedSkill } = draft.update;
    const { restoredTargetLanguage, setRestoredTargetLanguage } = draft.targetLanguage;

    return useCallback(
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
        [
            canSend,
            clearSelection,
            guidance,
            isTranslation,
            onRequest,
            rememberSkill,
            restoredTargetLanguage,
            selectedSkill,
            setGuidance,
            setSelectedSkill,
            setRestoredTargetLanguage,
            skillOffset,
            translationLanguages
        ]
    );
}
