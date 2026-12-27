import type { EditorNote } from "@skladno/shared";
import { useIntl } from "react-intl";
import { useId, useState } from "react";
import { ChevronRightIcon } from "../../../../ui/icons.js";
import { DisclosureRegion } from "../../../../ui/primitives.js";


export function AssistantEditorNotes({ notes }: { notes: readonly EditorNote[] }) {
    const intl = useIntl();
    const [expanded, setExpanded] = useState(false);
    const regionId = useId();
    if (!notes.length)
        return null;

    return <div className="mb-2 text-xs text-muted">
        <button
            type="button"
            aria-expanded={expanded}
            aria-controls={regionId}
            onClick={() => setExpanded((open) => !open)}
            className={("flex min-h-9 w-full items-center gap-2 rounded-control text-left transition-colors hover:text-ink " +
                "focus-visible:outline focus-visible:outline-brand motion-reduce:transition-none")}>
            <ChevronRightIcon className={"size-3 shrink-0 translate-y-px transition-transform duration-200 " +
                `motion-reduce:transition-none ${expanded ? "rotate-90" : ""}`} />
            {intl.formatMessage({ id: "notes.included" })}
            <span className="ml-auto tabular-nums">{intl.formatNumber(notes.length)}</span>
        </button>
        <DisclosureRegion id={regionId} expanded={expanded}>
            <ul className="ml-1.5 mb-2 space-y-3 border-l border-border pl-4 pt-1 pb-1">
                {notes.map(
                    (note) => (
                        <li key={note.id} className="min-w-0 space-y-1">
                            <p className="truncate text-xs text-muted" title={note.anchor.preview}>{note.anchor.preview}</p>
                            <p className="whitespace-pre-wrap break-words text-xs leading-5 text-ink/85">{note.text}</p>
                        </li>
                    )
                )}
            </ul>
        </DisclosureRegion>
    </div>;
}
