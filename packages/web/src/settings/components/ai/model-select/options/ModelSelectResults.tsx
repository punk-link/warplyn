import { useIntl } from "react-intl";
import { ModelSelectOption } from "./ModelSelectOption.js";
import type { ModelSelectProps } from "../contracts/model-select-props.js";
import type { ModelSelectState } from "../state/hooks/use-model-select-state.js";


export function ModelSelectResults({ props, state }: { props: ModelSelectProps; state: ModelSelectState }) {
    const { label, allowEmpty, value, placeholder, onChange } = props;
    const { visibleModels } = state.models;
    const { close } = state.menu;
    const intl = useIntl();

    return (
        <div
            className={
                "min-h-0 overflow-y-auto pl-1 [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
                "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong"
            }
            role="listbox"
            aria-label={label}
        >
            {allowEmpty && (
                <EmptyModelOption
                    selected={!value}
                    placeholder={placeholder}
                    select={() => {
                        onChange("");
                        close();
                    }} />
            )}
            {visibleModels.map(
                (model) => (
                    <ModelSelectOption
                        key={model.id}
                        model={model}
                        options={props}
                        close={close} />
                )
            )}
            {visibleModels.length === 0 && (
                <p className="px-2 py-3 text-sm text-muted" role="status">
                    {intl.formatMessage({ id: "settings.noMatchingModels" })}
                </p>
            )}
        </div>
    );
}


function EmptyModelOption({ selected, placeholder, select }: { selected: boolean; placeholder: string; select: () => void }) {
    return (
        <button
            type="button"
            role="option"
            aria-selected={selected}
            className={
                "flex min-h-9 w-full items-center rounded-control px-2 text-left text-sm text-muted " +
                "hover:bg-brand-soft hover:text-brand focus:outline-none " +
                "focus-visible:ring-2 focus-visible:ring-brand"
            }
            onClick={select}>
            {placeholder}
        </button>
    );
}
