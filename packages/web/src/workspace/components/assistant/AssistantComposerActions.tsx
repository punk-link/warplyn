import { useEffect, useRef, type RefObject } from "react";
import { useIntl } from "react-intl";

import { AssistantIcon, ChevronDownIcon, CloseIcon, InfoIcon, UserIcon } from "../../../ui/icons.js";
import { Button } from "../../../ui/primitives.js";
import type { AssistantSelectionScope } from "../../state/assistant/assistant-messages-state.js";
import type { AssistantSkillPickerControls } from "./assistant-composer-plugins.js";
import { getSelectionPreview } from "./assistant-messages.js";
import type { AssistantComposerSkill } from "./AssistantSkillTagNode.js";


interface AssistantQuickActionsPicker extends AssistantSkillPickerControls {
    activeSkillIndex: number;
    setActiveSkillIndex: (value: number) => void;
    showAllSkills: boolean;
    setShowAllSkills: (value: boolean) => void;
    searchingSkills: boolean;
    hasMoreSkills: boolean;
}


export function AssistantQuickActions(
    { context, picker }: {
        context: { state: "idle" | "streaming" | "error"; composer: RefObject<HTMLDivElement> };
        picker: AssistantQuickActionsPicker;
    }
) {
    const { quickActionsOpen, availableSkills, setQuickActionsOpen, setActiveSkillIndex } = picker;
    const intl = useIntl();
    const pickerRoot = useRef<HTMLDivElement>(null);

    useEffect(
        () => {
            function closeOnOutsideMouseDown(event: MouseEvent) {
                if (event.target instanceof Node && !pickerRoot.current?.contains(event.target))
                    setQuickActionsOpen(false);
            }


            document.addEventListener("mousedown", closeOnOutsideMouseDown);
            return () => document.removeEventListener("mousedown", closeOnOutsideMouseDown);
        },
        [setQuickActionsOpen]
    );


    return <div ref={pickerRoot} className="relative">
        <Button
            className="inline-grid size-8 place-items-center rounded-l-none border-l-0 !p-0"
            variant="quiet"
            aria-label={intl.formatMessage({ id: "assistant.quickActions" })}
            aria-expanded={quickActionsOpen}
            aria-controls={quickActionsOpen ? "assistant-skill-picker" : undefined}
            aria-haspopup="listbox"
            onClick={() => setQuickActionsOpen(
                (open) => {
                    if (!open)
                        setActiveSkillIndex(0);

                    return !open;
                }
            )}><ChevronDownIcon className={`size-4 transition-transform duration-150 motion-reduce:transition-none ${quickActionsOpen ? "rotate-180" : ""}`} />
        </Button>
        {quickActionsOpen && (
            <SkillPickerMenu context={context} picker={picker} />
        )}
        {quickActionsOpen && <span className="sr-only" aria-live="polite">{availableSkills.length ? intl.formatMessage({ id: "assistant.skillResultCount" }, { count: availableSkills.length }) : intl.formatMessage({ id: "assistant.skillNoMatches" })}</span>}
    </div>;
}


function SkillOption(
    { skill, index, state, activeSkillIndex, selectSkill, focusQuickAction, setQuickActionsOpen, composer }: {
        skill: AssistantComposerSkill;
        index: number;
        state: "idle" | "streaming" | "error";
        activeSkillIndex: number;
        selectSkill: AssistantSkillPickerControls["selectSkill"];
        focusQuickAction: (index: number) => void;
        setQuickActionsOpen: AssistantSkillPickerControls["setQuickActionsOpen"];
        composer: RefObject<HTMLDivElement>;
    }
) {
    const hintId = `assistant-skill-hint-${skill.id}`;
    const speedHintId = `assistant-skill-speed-hint-${skill.id}`;
    const describedBy = [skill.description ? hintId : undefined, skill.speedHint ? speedHintId : undefined].filter(Boolean).join(" ");

    return <Button
        data-assistant-skill
        className="flex w-full justify-start gap-2 text-xs"
        id={`assistant-skill-option-${skill.id}`}
        role="option"
        aria-label={skill.name}
        aria-describedby={describedBy || undefined}
        title={skill.description || undefined}
        aria-selected={index === activeSkillIndex}
        disabled={state === "streaming"}
        variant="quiet"
        onClick={(event) => selectSkill(skill, event.ctrlKey)}
        onKeyDown={(event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                selectSkill(skill, event.ctrlKey);
            }

            if (event.key === "ArrowDown") {
                event.preventDefault();
                focusQuickAction(index + 1);
            }

            if (event.key === "ArrowUp") {
                event.preventDefault();
                focusQuickAction(index - 1);
            }

            if (event.key === "Escape") {
                event.preventDefault();
                setQuickActionsOpen(false);
                composer.current?.focus();
            }
        }}>
        <span className="flex min-w-0 items-center">
            {skill.source === "built-in" ? <AssistantIcon className="mr-2 size-4 shrink-0 text-muted" /> : <UserIcon className="mr-2 size-4 shrink-0 text-muted" />}
            <span className="truncate">{skill.name}</span>
        </span>
        {skill.description && <>
            <span id={hintId} className="sr-only">{skill.description}</span>
        </>}
        {skill.speedHint && <>
            <span title={skill.speedHint} className="ml-auto shrink-0 text-muted" aria-hidden="true"><InfoIcon className="size-4" /></span>
            <span id={speedHintId} className="sr-only">{skill.speedHint}</span>
        </>}
    </Button>;
}


export function SelectionChip({ selection, clearSelection }: { selection?: AssistantSelectionScope; clearSelection?: () => void }) {
    const intl = useIntl();
    if (!selection)
        return null;

    return <span
        data-assistant-composer-decoration
        className={("mx-1 inline-flex h-5 min-h-0 max-w-[calc(100%-0.5rem)] items-center gap-1 align-middle rounded-full border border-border bg-surface px-1.5 " +
        "text-xs font-semibold text-muted")}
        aria-label={intl.formatMessage({ id: "assistant.articleSelection" })}
        title={selection.preview}>
        <span className="relative -top-px max-w-48 truncate">{getSelectionPreview(selection.preview)}</span>
        <button
            type="button"
            className="inline-grid size-3 min-h-0 place-items-center rounded-full p-0 text-muted hover:bg-surface-supporting"
            aria-label={intl.formatMessage({ id: "assistant.clearArticleSelection" })}
            onClick={clearSelection}><CloseIcon className="size-2" />
        </button>
    </span>;
}


function SkillPickerMenu({ context, picker }: { context: Parameters<typeof AssistantQuickActions>[0]["context"]; picker: AssistantQuickActionsPicker }) {
    const intl = useIntl();
    const { showAllSkills, searchingSkills, hasMoreSkills, setShowAllSkills, setActiveSkillIndex } = picker;

    return <div className="absolute bottom-full right-0 z-10 mb-2 w-56 rounded-panel border border-border bg-surface-raised p-1 shadow-raised">
        <SkillPickerOptions context={context} picker={picker} />
        {!searchingSkills && hasMoreSkills && (
            <Button
                className="w-full justify-start text-xs"
                variant="quiet"
                aria-pressed={showAllSkills}
                aria-controls="assistant-skill-picker"
                onClick={() => {
                    setActiveSkillIndex(0);
                    setShowAllSkills(!showAllSkills);
                }}>{intl.formatMessage({ id: showAllSkills ? "assistant.showRecentSkills" : "assistant.showAllSkills" })}
            </Button>
        )}
        <p id="assistant-skill-picker-hint" className="border-t border-border px-3 py-2 text-xs text-muted">
            {intl.formatMessage({ id: "assistant.customSkillsHint" })}
        </p>
    </div>;
}


function SkillPickerOptions({ context, picker }: Parameters<typeof SkillPickerMenu>[0]) {
    const intl = useIntl();
    const { state, composer } = context;
    const { availableSkills, activeSkillIndex, setQuickActionsOpen, selectSkill, focusQuickAction } = picker;

    return <div
        id="assistant-skill-picker"
        role="listbox"
        aria-label={intl.formatMessage({ id: "assistant.quickActions" })}
        aria-describedby="assistant-skill-picker-hint"
        className={"max-h-72 overflow-y-auto [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] " +
                    "[&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-button]:hidden " +
                    "[&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong"}>
        {availableSkills.length
            ? availableSkills.map(
                (skill, index) => (
                    <SkillOption
                        key={skill.id}
                        skill={skill}
                        index={index}
                        state={state}
                        activeSkillIndex={activeSkillIndex}
                        selectSkill={selectSkill}
                        focusQuickAction={focusQuickAction}
                        setQuickActionsOpen={setQuickActionsOpen}
                        composer={composer} />
                )
            )
            : <p className="px-3 py-2 text-xs text-muted" role="status">{intl.formatMessage({ id: "assistant.skillNoMatches" })}</p>}
    </div>;
}
