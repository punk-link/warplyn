import type { ModelPreferences } from "@skladno/shared";
import type { ModelSelectProps } from "./model-select/contracts/model-select-props.js";
import { ModelSelect } from "./model-select/ModelSelect.js";
import { ReasoningEffortSelect } from "./model-select/ReasoningEffortSelect.js";


export function ModelAndReasoning(
    {
        model,
        effort,
        onEffortChange,
        "aria-describedby": describedBy,
    }: {
        model: ModelSelectProps;
        effort?: ModelPreferences["reasoningEffort"];
        onEffortChange?: (value: NonNullable<ModelPreferences["reasoningEffort"]>) => void;
        "aria-describedby"?: string;
    }
) {
    return (
        <div>
            <ModelSelect {...model} aria-describedby={describedBy} />
            {onEffortChange && <ReasoningEffortSelect value={effort} onChange={onEffortChange} />}
        </div>
    );
}


export { getModelProvider, providerMessages } from "./model-select/model-select-presentation.js";
