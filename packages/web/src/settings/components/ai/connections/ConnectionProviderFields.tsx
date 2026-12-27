import { AI_PROVIDER, isAiProvider, type AiProvider } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Select } from "../../../../ui/primitives.js";
import { Control } from "../../SettingRow.js";
import type { ConnectionFieldValue } from "./contracts/connection-field-value.js";
import { getConnectionProviderMessage } from "./connection-provider-message.js";


export function ConnectionProviderFields({ model }: { model: ConnectionFieldValue<AiProvider> }) {
    const intl = useIntl();
    return (
        <>
            <Control
                label={intl.formatMessage({ id: "settings.provider" })}
                hint={intl.formatMessage({ id: "settings.providerHint" })}
            >
                <Select
                    aria-label={intl.formatMessage({ id: "settings.provider" })}
                    value={model.value}
                    onChange={(event) => {
                        if (isAiProvider(event.target.value))
                            model.setValue(event.target.value);
                    }}
                >
                    {Object.values(AI_PROVIDER).map(
                        (provider) => (
                            <option key={provider} value={provider}>
                                {intl.formatMessage({ id: getConnectionProviderMessage(provider) })}
                            </option>
                        )
                    )}
                </Select>
            </Control>
            <p className="mt-3 text-sm leading-5 text-muted">
                {intl.formatMessage({ id: "settings.providerLimitations" })}
            </p>
        </>
    );
}
