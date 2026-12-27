import { ChevronDownIcon } from "../../../../ui/icons.js";
import { ProviderIcon } from "./providers/ProviderIcon.js";
import { getModelProvider } from "./model-select-presentation.js";
import type { ModelSelectProps } from "./contracts/model-select-props.js";
import { useModelSelectState, type ModelSelectState } from "./state/hooks/use-model-select-state.js";
import { ModelSelectSummary } from "./ModelSelectSummary.js";
import { ModelSelectPopup } from "./ModelSelectPopup.js";


export function ModelSelect(props: ModelSelectProps) {
    const state = useModelSelectState(props);
    const { ref: select, open, close } = state.menu;
    if (props.disabled)
        return <DisabledModelSelect props={props} state={state} />;

    return (
        <details
            ref={select}
            open={open}
            className="group relative"
            onKeyDown={(event) => {
                if (event.key === "Escape") {
                    close();
                    select.current?.querySelector("summary")?.focus();
                }
            }}
        >
            <ModelSelectSummary props={props} state={state} />
            <ModelSelectPopup props={props} state={state} />
        </details>
    );
}


function DisabledModelSelect({ props, state }: { props: ModelSelectProps; state: ModelSelectState }) {
    const { label, "aria-describedby": describedBy } = props;
    const { selectedModel, selectedLabel } = state.models;
    return (
        <div
            aria-label={label}
            aria-describedby={describedBy}
            aria-disabled="true"
            className={
                "relative flex min-h-10 w-full items-center gap-2 rounded-control border border-border " +
                "bg-surface-raised px-3 py-2 pr-10 text-sm leading-5 text-ink opacity-55"
            }
        >
            {selectedModel && (
                <ProviderIcon
                    provider={getModelProvider(selectedModel.model, selectedModel.provider)}
                    viaProvider={selectedModel.provider}
                />
            )}
            <span className="truncate">{selectedLabel}</span>
            <ChevronDownIcon className="absolute right-3 size-4 text-muted" />
        </div>
    );
}
