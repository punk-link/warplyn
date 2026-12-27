import { type AiProvider } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Button, Field } from "../../../../ui/primitives.js";
import { Control } from "../../SettingRow.js";
import type { ConnectionFieldValue } from "./contracts/connection-field-value.js";
import { ConnectionProviderFields } from "./ConnectionProviderFields.js";


export function ManagedConnectionForm(
    {
        provider,
        label,
        credential,
        add,
    }: {
        provider: ConnectionFieldValue<AiProvider>;
        label: ConnectionFieldValue;
        credential: ConnectionFieldValue;
        add?: () => void;
    }
) {
    const intl = useIntl();
    return (
        <div className="mt-5 mb-6">
            <h3 className="text-sm font-semibold">{intl.formatMessage({ id: "settings.addApiKey" })}</h3>
            <p className="mt-1 text-sm leading-5 text-muted">{intl.formatMessage({ id: "settings.addApiKeyHint" })}</p>
            <div className="mt-4 border-l border-border-strong pl-4">
                <div className="mb-4">
                    <ConnectionProviderFields model={provider} />
                </div>
                <ManagedCredentialFields label={label} credential={credential} />
                <div className="mt-4">
                    <Button className="w-fit" variant="secondary" onClick={add}>
                        {intl.formatMessage({ id: "settings.addApiKeyButton" })}
                    </Button>
                </div>
            </div>
        </div>
    );
}


function ManagedCredentialFields(
    {
        label,
        credential,
    }: {
        label: ConnectionFieldValue;
        credential: ConnectionFieldValue;
    }
) {
    const intl = useIntl();
    return (
        <div className="grid gap-3">
            <Control
                label={intl.formatMessage({ id: "settings.connectionName" })}
                hint={intl.formatMessage({ id: "settings.connectionNameHint" })}
            >
                <Field
                    type="text"
                    value={label.value}
                    placeholder={intl.formatMessage({ id: "settings.connectionNamePlaceholder" })}
                    onChange={(event) => label.setValue(event.target.value)}
                />
            </Control>
            <Control
                label={intl.formatMessage({ id: "settings.apiKey" })}
                hint={intl.formatMessage({ id: "settings.apiKeyHint" })}
            >
                <Field
                    type="password"
                    value={credential.value}
                    placeholder={intl.formatMessage({ id: "settings.apiKeyPlaceholder" })}
                    autoComplete="off"
                    onChange={(event) => credential.setValue(event.target.value)}
                />
            </Control>
        </div>
    );
}
