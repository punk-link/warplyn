import { defaultGeneralSettings } from "@skladno/shared";
import { act, renderHook } from "@testing-library/react";
import { createIntl } from "react-intl";
import { expect, it, vi } from "vitest";
import { messages } from "../../../../../../src/i18n/messages.js";
import { useAssistantComposer } from "../../../../../../src/workspace/components/assistant/composer/hooks/use-assistant-composer.js";
import { skillCatalogFixture } from "../../../../skill-catalog.test-fixture.js";


it.each(
    [
        { immediate: false, fingerprint: "old", invalidated: true },
        { immediate: true, fingerprint: "old", invalidated: true },
        { immediate: true, fingerprint: "", invalidated: false },
    ]
)(
    "blocks normal and immediate Skill sending with invalid or pending scope: %j",
    async ({ immediate, fingerprint, invalidated }) => {
        const onRequest = vi.fn().mockResolvedValue(undefined);
        const { result } = renderHook(
            () => useAssistantComposer(
                {
                    intl: createIntl({ locale: "en", messages }),
                    state: "idle",
                    onRequest,
                    onCancel: vi.fn(),
                    translationLanguages: [],
                    authorSkills: skillCatalogFixture,
                    assistantSendMode: defaultGeneralSettings.assistantSendMode,
                    shortcutOverrides: {},
                    selection: { articleId: "one", fingerprint, preview: "Old passage", startOffset: 0, endOffset: 11, invalidated },
                }
            )
        );
        const skill = result.current.catalog.availableSkills.find((candidate) => candidate.id === "flow_and_clarity")!;
        await act(async () => result.current.picker.selectSkill(skill, immediate));
        act(() => result.current.actions.send());
        expect(result.current.availability.canSend).toBe(false);
        expect(result.current.value.selectedSkill?.id).toBe("flow_and_clarity");
        expect(onRequest).not.toHaveBeenCalled();
    }
);


it(
    "catalog refresh does not overwrite text edited after restoring a checkpoint",
    () => {
        const options = {
            intl: createIntl({ locale: "en", messages }),
            state: "idle" as const,
            onRequest: vi.fn().mockResolvedValue(undefined),
            onCancel: vi.fn(),
            translationLanguages: [],
            assistantSendMode: defaultGeneralSettings.assistantSendMode,
            shortcutOverrides: {},
            restoredComposer: { text: "Restored direction", skillId: "flow_and_clarity", usedSelection: false },
        };
        const { result, rerender } = renderHook(({ skills }) => useAssistantComposer({ ...options, authorSkills: skills }), { initialProps: { skills: skillCatalogFixture } });
        act(
            () =>
                result.current.actions.onChange(
                    {
                        guidance: "My new direction",
                        selectedSkill: result.current.value.selectedSkill,
                        skillOffset: 0,
                        caretOffset: 16,
                    }
                ),
        );
        rerender({ skills: [...skillCatalogFixture] });
        expect(result.current.value.guidance).toBe("My new direction");
        expect(result.current.value.selectedSkill?.name).toBe("Improve flow and clarity");
    }
);
