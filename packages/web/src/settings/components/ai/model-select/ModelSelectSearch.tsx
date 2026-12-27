import { useIntl } from "react-intl";
import { SearchIcon, CloseIcon } from "../../../../ui/icons.js";
import { Field } from "../../../../ui/primitives.js";
import type { ModelSelectState } from "./state/hooks/use-model-select-state.js";


export function ModelSelectSearch({ state }: { state: ModelSelectState["search"] }) {
    const { query, setQuery, ref: search } = state;
    const intl = useIntl();
    return (
        <div className="relative">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Field
                ref={search}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={intl.formatMessage({ id: "settings.searchModels" })}
                placeholder={intl.formatMessage({ id: "settings.searchModels" })}
                className="pl-9 pr-10"
            />
            {query && (
                <button
                    type="button"
                    aria-label={intl.formatMessage({ id: "settings.clearModelSearch" })}
                    className={
                        "absolute right-0 top-1/2 inline-grid size-9 -translate-y-1/2 place-items-center rounded-control " +
                        "border border-transparent p-1 text-brand " +
                        "transition-colors hover:bg-brand-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                    }
                    onClick={() => {
                        setQuery("");
                        search.current?.focus();
                    }}
                >
                    <CloseIcon className="size-4" />
                </button>
            )}
        </div>
    );
}
