import { type AiProvider } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Banner, Button, Field } from "../../../../ui/primitives.js";
import { Control } from "../../SettingRow.js";
import type { ConnectionFieldValue } from "./contracts/connection-field-value.js";
import { ConnectionProviderFields } from "./ConnectionProviderFields.js";


export function EnvironmentConnectionForm(
    {
        provider,
        label,
        environment,
        add,
        error,
    }: {
        provider: ConnectionFieldValue<AiProvider>;
        label: ConnectionFieldValue;
        environment: ConnectionFieldValue;
        add: () => void;
        error?: string;
    }
) {
    const intl = useIntl();
    return (
        <div className="mt-5 mb-6">
            <h3 className="text-sm font-semibold">{intl.formatMessage({ id: "settings.addConnection" })}</h3>
            <p className="mt-1 text-sm leading-5 text-muted">{intl.formatMessage({ id: "settings.connectionHint" })}</p>
            <div className="mt-4 border-l border-border-strong pl-4">
                <div className="mb-4">
                    <ConnectionProviderFields model={provider} />
                </div>
                <EnvironmentCredentialFields label={label} environment={environment} />
                {error && (
                    <Banner className="mt-4" tone="warning" role="alert">
                        <span>{error}</span>
                    </Banner>
                )}
                <div className="mt-4">
                    <Button className="w-fit" variant="secondary" onClick={add}>
                        {intl.formatMessage({ id: "settings.addConnectionButton" })}
                    </Button>
                </div>
            </div>
        </div>
    );
}


function EnvironmentCredentialFields(
    {
        label,
        environment,
    }: {
        label: ConnectionFieldValue;
        environment: ConnectionFieldValue;
    }
) {
    const intl = useIntl();
    const handleTextFieldPaste =
        (value: string, setValue: (next: string) => void) => (event: React.ClipboardEvent<HTMLInputElement>) => {
            const pasted = event.clipboardData.getData("text");
            if (!pasted)
                return;

            event.preventDefault();
            setValue(
                pasteIntoField(value, pasted, event.currentTarget.selectionStart, event.currentTarget.selectionEnd),
            );
        };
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
                    onPaste={handleTextFieldPaste(label.value, label.setValue)}
                />
            </Control>
            <Control
                label={intl.formatMessage({ id: "settings.environmentName" })}
                hint={intl.formatMessage({ id: "settings.environmentNameHint" })}
            >
                <Field
                    type="text"
                    value={environment.value}
                    placeholder={intl.formatMessage({ id: "settings.environmentNamePlaceholder" })}
                    onChange={(event) => environment.setValue(event.target.value)}
                    onPaste={handleTextFieldPaste(environment.value, environment.setValue)}
                />
            </Control>
        </div>
    );
}


function pasteIntoField(
    current: string,
    pasted: string,
    selectionStart: number | null,
    selectionEnd: number | null,
): string {
    const start = selectionStart ?? current.length;
    const end = selectionEnd ?? start;
    return `${current.slice(0, start)}${pasted}${current.slice(end)}`;
}
