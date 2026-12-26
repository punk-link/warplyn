import type { ModelPreferences } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Select } from "../../../../ui/primitives.js";


function isReasoningEffort(value: string): value is "low" | "medium" | "high" {
    return value === "low" || value === "medium" || value === "high";
}


export function ReasoningEffortSelect(
    {
        value,
        onChange,
    }: {
        value?: ModelPreferences["reasoningEffort"];
        onChange: (value: NonNullable<ModelPreferences["reasoningEffort"]>) => void;
    }
) {
    const intl = useIntl();
    return (
        <div className="mt-3">
            <Select
                aria-label={intl.formatMessage({ id: "settings.reasoningEffort" })}
                title={intl.formatMessage({ id: "settings.reasoningEffortHint" })}
                value={value ?? "medium"}
                onChange={(event) => {
                    if (isReasoningEffort(event.target.value))
                        onChange(event.target.value);
                }}
            >
                <option value="low">{intl.formatMessage({ id: "settings.reasoningLow" })}</option>
                <option value="medium">{intl.formatMessage({ id: "settings.reasoningMedium" })}</option>
                <option value="high">{intl.formatMessage({ id: "settings.reasoningHigh" })}</option>
            </Select>
        </div>
    );
}
