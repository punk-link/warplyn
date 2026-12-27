import { ModelSelectSearch } from "./ModelSelectSearch.js";
import { ModelVendorTabs } from "./ModelVendorTabs.js";
import { ModelSelectResults } from "./options/ModelSelectResults.js";
import type { ModelSelectProps } from "./contracts/model-select-props.js";
import type { ModelSelectState } from "./state/hooks/use-model-select-state.js";


export function ModelSelectPopup({ props, state }: { props: ModelSelectProps; state: ModelSelectState }) {
    const { opensUpward } = state.menu;
    const placement = opensUpward ? "bottom-full mb-1" : "top-full mt-1";
    return (
        <div
            className={`absolute z-10 w-full rounded-control border border-border bg-surface-raised p-1 shadow-raised ${placement}`}
        >
            <ModelSelectSearch state={state.search} />
            <div className="mt-1 grid h-52 grid-cols-[3rem_minmax(0,1fr)]">
                <ModelVendorTabs tabs={state.models.tabs} selection={state.vendor} />
                <ModelSelectResults props={props} state={state} />
            </div>
        </div>
    );
}
