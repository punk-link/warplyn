import { ChevronDownIcon } from "../../../../ui/icons.js";
import { getModelProvider } from "./model-select-presentation.js";
import { ProviderIcon } from "./providers/ProviderIcon.js";
import type { ModelSelectProps } from "./contracts/model-select-props.js";
import type { ModelSelectState } from "./state/hooks/use-model-select-state.js";


export function ModelSelectSummary({ props, state }: { props: ModelSelectProps; state: ModelSelectState }) {
    const { label, "aria-describedby": describedBy } = props;
    const { selectedModel, selectedLabel } = state.models;
    return (
        <summary
            role="button"
            aria-label={label}
            aria-describedby={describedBy}
            className={
                "flex min-h-10 w-full cursor-pointer list-none items-center gap-2 rounded-control border border-border bg-surface-raised px-3 py-2 pr-10 " +
                "text-sm leading-5 text-ink transition-colors hover:border-brand/45 hover:bg-brand-soft focus:outline-none focus-visible:ring-2 " +
                "focus-visible:ring-brand [&::-webkit-details-marker]:hidden"
            }
            onClick={state.menu.toggle}
        >
            {selectedModel && (
                <ProviderIcon
                    provider={getModelProvider(selectedModel.model, selectedModel.provider)}
                    viaProvider={selectedModel.provider}
                />
            )}
            <span className="truncate">{selectedLabel}</span>
            <ChevronDownIcon className="absolute right-3 size-4 text-muted transition-transform group-open:rotate-180" />
        </summary>
    );
}
