import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { useIntl } from "react-intl";
import { Button, Dialog } from "../../../../ui/primitives.js";
import type { AssistantSelectionScope } from "../../../state/assistant/selection/assistant-selection.js";


export function SelectionInspectionDialog({ selection, close }: { selection: AssistantSelectionScope; close: () => void }) {
    const intl = useIntl();
    const dialog = useRef<HTMLDialogElement>(null);
    const passage = useRef<HTMLParagraphElement>(null);
    const headingId = useId();
    const dismiss = () => {
        dialog.current?.close();
        close();
    };
    useEffect(
        () => {
            const element = dialog.current;
            element?.showModal();
            passage.current?.focus();

            return () => element?.close();
        },
        []
    );

    return createPortal(
        <Dialog
            ref={dialog}
            className="w-full max-w-[calc(100vw-2rem)] sm:max-w-xl"
            aria-labelledby={headingId}
            onClick={(event) => event.stopPropagation()}
            onCancel={(event) => {
                event.preventDefault();
                dismiss();
            }}>
            <h2 id={headingId} className="font-semibold">{intl.formatMessage({ id: "assistant.articleSelection" })}</h2>
            <p ref={passage} tabIndex={0}
                className={("mt-3 max-h-[60dvh] overflow-auto whitespace-pre-wrap break-words text-sm " +
                "focus-visible:outline focus-visible:outline-brand")}>
                {selection.preview}
            </p>
            <div className="mt-4 flex justify-end">
                <Button variant="secondary" onClick={dismiss}>{intl.formatMessage({ id: "assistant.closeSelectionInspection" })}</Button>
            </div>
        </Dialog>,
        document.body
    );
}
