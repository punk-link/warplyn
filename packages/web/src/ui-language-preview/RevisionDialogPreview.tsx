import { useIntl } from "react-intl";
import { Button, Dialog } from "../ui/primitives.js";


export function RevisionDialogPreview({ dialogOpen, close }: { dialogOpen: boolean; close: () => void }) {
    const intl = useIntl();

    return <Dialog open={dialogOpen} aria-labelledby="preview-dialog-title" className="w-full max-w-md">
        <h2 id="preview-dialog-title" className="text-base font-semibold">
            {intl.formatMessage({ id: "preview.restoreThisRevision" })}
        </h2>
        <p className="mt-2 text-sm text-muted">{intl.formatMessage({ id: "preview.restoringAppendsANewRevisionExisting" })}</p>
        <div className="mt-5 flex justify-end gap-2">
            <Button variant="secondary" onClick={close}>
                {intl.formatMessage({ id: "preview.cancel" })}
            </Button>
            <Button onClick={close}>{intl.formatMessage({ id: "preview.restoreRevision" })}</Button>
        </div>
    </Dialog>;
}

