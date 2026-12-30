import { useIntl } from "react-intl";
import { useRef, useState } from "react";
import { CloseIcon } from "../../../../ui/icons.js";
import type { AssistantSelectionScope } from "../../../state/assistant/history/assistant-messages-state.js";
import { getSelectionPreview } from "../messages/assistant-messages.js";
import { SelectionInspectionDialog } from "./selection-inspection-dialog.js";


export function SelectionChip({ selection, clearSelection }: { selection?: AssistantSelectionScope; clearSelection?: () => void }) {
    const intl = useIntl();
    const [inspecting, setInspecting] = useState(false);
    const trigger = useRef<HTMLButtonElement>(null);
    if (!selection)
        return null;

    return <><span
        data-assistant-composer-decoration
        className={("mx-1 inline-flex h-5 min-h-0 max-w-[calc(100%-0.5rem)] items-center gap-1 align-baseline " +
        "rounded-full border border-border bg-surface px-1.5 " +
        "text-xs font-semibold text-muted")}
        aria-label={intl.formatMessage({ id: "assistant.articleSelection" })}
        title={selection.preview}>
        <button
            ref={trigger}
            type="button"
            className="min-h-0 max-w-48 truncate rounded-full text-left focus-visible:outline focus-visible:outline-brand"
            aria-label={intl.formatMessage({ id: "assistant.inspectArticleSelection" })}
            aria-haspopup="dialog"
            aria-expanded={inspecting}
            onClick={() => setInspecting(true)}>{getSelectionPreview(selection.preview)}
        </button>
        <button
            type="button"
            className={("inline-grid size-3 min-h-0 place-items-center rounded-full p-0 text-muted hover:bg-surface-supporting " +
                "focus-visible:outline focus-visible:outline-brand")}
            aria-label={intl.formatMessage({ id: "assistant.clearArticleSelection" })}
            onClick={clearSelection}><CloseIcon className="size-2" />
        </button>
    </span>
    {inspecting && (
        <SelectionInspectionDialog selection={selection} close={() => {
            setInspecting(false);
            trigger.current?.focus();
        }} />
    )}
    </>;
}
