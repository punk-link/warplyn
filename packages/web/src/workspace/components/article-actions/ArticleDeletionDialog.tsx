import { useIntl } from "react-intl";
import { Button, Dialog } from "../../../ui/primitives.js";


export function ArticleDeletionDialog(
    { titleId, articleTitle, groupCount, close, confirm }: {
        titleId: string;
        articleTitle: string;
        groupCount: number;
        close: () => void;
        confirm: () => void;
    }
) {
    const intl = useIntl();
    return (
        <Dialog
            className="w-full max-w-[calc(100vw-2rem)] sm:max-w-3xl"
            open
            aria-labelledby={titleId}
            onCancel={(event) => {
                event.preventDefault();
                close();
            }}>
            <h2 id={titleId} className="text-lg font-semibold">{intl.formatMessage({ id: "articleHeader.deleteConfirmationTitle" })}</h2>
            <p className="mt-2 text-sm leading-6 text-muted">
                {intl.formatMessage({ id: "articleHeader.deleteGroupConfirmationDescription" }, { articleTitle, count: groupCount })}
            </p>
            <div className="mt-5 flex justify-end gap-2">
                <Button variant="secondary" autoFocus onClick={close}>{intl.formatMessage({ id: "editor.cancel" })}</Button>
                <Button variant="danger" onClick={confirm}>{intl.formatMessage({ id: "articleHeader.confirmDeleteArticle" })}</Button>
            </div>
        </Dialog>
    );
}
