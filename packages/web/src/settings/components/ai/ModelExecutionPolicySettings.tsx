import type { AiConnection, ModelExecutionPolicy, ModelExecutionPolicySettings as PolicySettings } from "@skladno/shared";
import type { ReactNode } from "react";
import { useId } from "react";
import { useIntl } from "react-intl";
import type { MessageId } from "../../../i18n/messages.js";
import { Select } from "../../../ui/primitives.js";
import { SettingsGroup } from "../SettingRow.js";


type PolicyField = keyof ModelExecutionPolicy;
type PolicyValue = ModelExecutionPolicy[PolicyField];
type EditablePolicyField = "firstTokenTimeoutMs" | "streamInactivityTimeoutMs" | "maxRetries" | "maxRetryAfterMs";


const timeoutValues = [5, 10, 15, 30, 45, 60, 120, 300, 600] as const;
const retryAfterValues = [0, 1, 2, 5, 10, 15, 30, 60] as const;
const fieldMessageIds: Record<PolicyField, { label: MessageId; hint: MessageId }> = {
    firstTokenTimeoutMs: {
        label: "settings.modelExecutionPolicy.firstTokenTimeoutMs",
        hint: "settings.modelExecutionPolicy.firstTokenTimeoutMsHint",
    },
    streamInactivityTimeoutMs: {
        label: "settings.modelExecutionPolicy.streamInactivityTimeoutMs",
        hint: "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint",
    },
    maxRetries: {
        label: "settings.modelExecutionPolicy.maxRetries",
        hint: "settings.modelExecutionPolicy.maxRetriesHint",
    },
    maxRetryAfterMs: {
        label: "settings.modelExecutionPolicy.maxRetryAfterMs",
        hint: "settings.modelExecutionPolicy.maxRetryAfterMsHint",
    },
};


function updateDefaultPolicy(
    settings: PolicySettings,
    field: PolicyField,
    value: PolicyValue,
): PolicySettings {
    return { ...settings, defaults: { ...settings.defaults, [field]: value } };
}


function updateConnectionOverride(
    settings: PolicySettings,
    connectionId: string,
    field: PolicyField,
    value: PolicyValue | "inherit",
): PolicySettings {
    const current = settings.connectionOverrides[connectionId] ?? {};
    const next = { ...current };
    applyConnectionOverride(next, field, value);

    const connectionOverrides = { ...settings.connectionOverrides };
    if (Object.keys(next).length === 0)
        delete connectionOverrides[connectionId];
    else
        connectionOverrides[connectionId] = next;

    return { ...settings, connectionOverrides };
}


function applyConnectionOverride(next: Partial<ModelExecutionPolicy>, field: PolicyField, value: PolicyValue | "inherit"): void {
    if (value === "inherit")
        delete next[field];
    else if (field === "firstTokenTimeoutMs")
        next.firstTokenTimeoutMs = value as number | null;
    else if (field === "streamInactivityTimeoutMs")
        next.streamInactivityTimeoutMs = value as number | null;
    else if (field === "maxRetries" && typeof value === "number")
        next.maxRetries = value;
    else if (field === "maxRetryAfterMs" && typeof value === "number")
        next.maxRetryAfterMs = value;

}


function isTimeoutPolicyField(field: EditablePolicyField): field is "firstTokenTimeoutMs" | "streamInactivityTimeoutMs" {
    return field === "firstTokenTimeoutMs" || field === "streamInactivityTimeoutMs";
}


function createPolicyOptions(
    field: EditablePolicyField,
    allowInherit: boolean,
    intl: ReturnType<typeof useIntl>,
    formatSeconds: (count: number) => string,
): ReactNode[] {
    const option = (value: string, text: string): ReactNode => <option key={value} value={value}>{text}</option>;
    const inheritOption = allowInherit
        ? [option("inherit", intl.formatMessage({ id: "settings.modelExecutionPolicy.inherit" }))]
        : [];

    if (isTimeoutPolicyField(field))
        return [
            ...inheritOption,
            option("off", intl.formatMessage({ id: "settings.modelExecutionPolicy.off" })),
            ...timeoutValues.map((seconds) => option(String(seconds * 1000), formatSeconds(seconds))),
        ];

    if (field === "maxRetries")
        return [
            ...inheritOption,
            ...Array.from(
                { length: 6 },
                (_unused, count) => option(
                    String(count),
                    intl.formatMessage({ id: "settings.modelExecutionPolicy.retryCount" }, { count })
                )
            ),
        ];

    return [
        ...inheritOption,
        ...retryAfterValues.map((seconds) => option(String(seconds * 1000), formatSeconds(seconds))),
    ];
}


function getSelectedValue(field: EditablePolicyField, value: PolicyValue, inherited: boolean): string {
    if (inherited)
        return "inherit";

    if (isTimeoutPolicyField(field) && value === null)
        return "off";

    return String(value);
}


function changePolicySelection(
    field: EditablePolicyField,
    onChange: (value: PolicyValue | "inherit") => void,
    value: string,
): void {
    if (value === "inherit") {
        onChange("inherit");
        return;
    }

    if (value === "off" && isTimeoutPolicyField(field)) {
        onChange(null);
        return;
    }

    onChange(Number(value));
}


function ModelExecutionPolicyField(
    props: {
        field: EditablePolicyField;
        value: PolicyValue;
        allowInherit?: boolean;
        inherited?: boolean;
        onChange: (value: PolicyValue | "inherit") => void;
    }
) {
    const intl = useIntl();
    const label = intl.formatMessage({ id: fieldMessageIds[props.field].label });
    const formatSeconds = (count: number) => intl.formatMessage({ id: "settings.modelExecutionPolicy.seconds" }, { count });
    const controlId = useId();
    const hintId = useId();
    const options = createPolicyOptions(props.field, props.allowInherit ?? false, intl, formatSeconds);
    const selected = getSelectedValue(props.field, props.value, props.inherited ?? false);

    return <div>
        <label className="text-sm font-medium" htmlFor={controlId}>{label}</label>
        <p id={hintId} className="mt-1 text-xs text-muted">{intl.formatMessage({ id: fieldMessageIds[props.field].hint })}</p>
        <div className="mt-2">
            <Select
                id={controlId}
                aria-describedby={hintId}
                value={selected}
                onChange={(event) => changePolicySelection(props.field, props.onChange, event.target.value)}>
                {options}
            </Select>
        </div>
    </div>;
}


export function ModelExecutionPolicySettings(
    { settings, connections, save }: {
        settings: PolicySettings;
        connections: AiConnection[];
        save: (next: PolicySettings) => Promise<void>;
    }
) {
    const intl = useIntl();
    const fields: EditablePolicyField[] = ["firstTokenTimeoutMs", "streamInactivityTimeoutMs", "maxRetries", "maxRetryAfterMs"];

    return (
        <SettingsGroup label={intl.formatMessage({ id: "settings.modelExecutionPolicy.title" })}>
            <p className="mt-1 text-sm leading-5 text-muted">
                {intl.formatMessage({ id: "settings.modelExecutionPolicy.description" })}
            </p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
                {fields.map(
                    (field) => (
                        <ModelExecutionPolicyField
                            key={field}
                            field={field}
                            value={settings.defaults[field]}
                            onChange={(value) => void save(updateDefaultPolicy(settings, field, value as PolicyValue))}
                        />
                    )
                )}
            </div>
            {connections.length > 0 && (
                <div className="mt-6">
                    <h3 className="text-sm font-semibold">
                        {intl.formatMessage({ id: "settings.modelExecutionPolicy.connections" })}
                    </h3>
                    <p className="mt-1 text-sm leading-5 text-muted">
                        {intl.formatMessage({ id: "settings.modelExecutionPolicy.connectionsHint" })}
                    </p>
                    <div className="mt-3 divide-y divide-border border-y border-border">
                        {connections.map(
                            (connection) => {
                                const override = settings.connectionOverrides[connection.id] ?? {};
                                return (
                                    <section className="py-4" key={connection.id}>
                                        <h4 className="text-sm font-medium">{connection.label}</h4>
                                        <div className="mt-3 grid gap-3 md:grid-cols-2">
                                            {fields.map(
                                                (field) => (
                                                    <ModelExecutionPolicyField
                                                        key={field}
                                                        field={field}
                                                        value={override[field] === undefined ? settings.defaults[field] : override[field]}
                                                        allowInherit
                                                        inherited={override[field] === undefined}
                                                        onChange={(value) => void save(updateConnectionOverride(settings, connection.id, field, value))}
                                                    />
                                                )
                                            )}
                                        </div>
                                    </section>
                                );
                            }
                        )}
                    </div>
                </div>
            )}
        </SettingsGroup>
    );
}
