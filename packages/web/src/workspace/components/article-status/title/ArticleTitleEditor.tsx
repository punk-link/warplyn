import { useIntl } from "react-intl";
import { Field } from "../../../../ui/primitives.js";
import type { ArticleTitleEditing } from "./hooks/use-article-title-editing.js";


export function ArticleTitleEditor({ editing }: { editing: ArticleTitleEditing }) {
    const intl = useIntl();
    return <h1 className="min-w-0 flex-1 text-xl font-semibold tracking-tight">
        {editing.editingTitle
            ? (
                <Field
                    autoFocus
                    aria-label={intl.formatMessage({ id: "articleHeader.title" })}
                    className="h-10 min-h-10 w-full px-2 text-xl font-semibold tracking-tight"
                    value={editing.title}
                    onBlur={editing.finishTitleEditing}
                    onChange={editing.onChange}
                    onKeyDown={editing.onKeyDown} />
            )
            : (
                <button
                    data-focus-area-entry
                    className="w-full truncate text-left hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    type="button"
                    aria-label={intl.formatMessage({ id: "articleHeader.rename" }, { articleTitle: editing.displayTitle })}
                    onClick={editing.startEditing}>{editing.displayTitle}
                </button>
            )}
    </h1>;
}

