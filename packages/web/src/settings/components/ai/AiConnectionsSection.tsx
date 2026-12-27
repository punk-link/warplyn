import { useState } from "react";
import { useIntl } from "react-intl";
import { SettingsGroup } from "../SettingRow.js";
import type { AiSettingsSectionProps } from "./contracts/AiSettingsTypes.js";
import type { ConnectionMethod } from "./connections/contracts/connection-method.js";
import type { ConnectionActions } from "./connections/contracts/connection-actions.js";
import { ConfiguredConnections } from "./connections/ConfiguredConnections.js";
import { ConnectionMethodChooser } from "./connections/ConnectionMethodChooser.js";
import { ManagedConnectionForm } from "./connections/ManagedConnectionForm.js";
import { EnvironmentConnectionForm } from "./connections/EnvironmentConnectionForm.js";


export function AiConnectionsSection(
    props: Pick<
        AiSettingsSectionProps,
        | "settings"
        | "connectionProvider"
        | "connectionName"
        | "environmentName"
        | "managedConnectionName"
        | "apiKey"
        | "connectionError"
        | "setConnectionProvider"
        | "setConnectionName"
        | "setEnvironmentName"
        | "setManagedConnectionName"
        | "setApiKey"
        | "onAddConnection"
        | "onAddManagedConnection"
        | "onSetConnectionActive"
        | "onRequestConnectionRename"
        | "canRenameManagedConnection"
        | "onRequestConnectionRemoval"
    >,
) {
    const intl = useIntl();
    const [connectionMethod, setConnectionMethod] = useState<ConnectionMethod | undefined>(
        props.onAddManagedConnection ? undefined : "environment-variable",
    );
    const actions: ConnectionActions = {
        setActive: props.onSetConnectionActive,
        requestRename: props.onRequestConnectionRename,
        requestRemoval: props.onRequestConnectionRemoval,
        canRenameManaged: props.canRenameManagedConnection,
    };
    const provider = { value: props.connectionProvider, setValue: props.setConnectionProvider };

    return (
        <SettingsGroup label={intl.formatMessage({ id: "settings.connections" })}>
            <ConfiguredConnections connections={props.settings.connections} actions={actions} />
            {props.onAddManagedConnection && (
                <ConnectionMethodChooser value={connectionMethod} select={setConnectionMethod} />
            )}
            {connectionMethod === "managed" && (
                <ManagedConnectionForm
                    provider={provider}
                    label={{ value: props.managedConnectionName, setValue: props.setManagedConnectionName }}
                    credential={{ value: props.apiKey, setValue: props.setApiKey }}
                    add={props.onAddManagedConnection}
                />
            )}
            {connectionMethod === "environment-variable" && (
                <EnvironmentConnectionForm
                    provider={provider}
                    label={{ value: props.connectionName, setValue: props.setConnectionName }}
                    environment={{ value: props.environmentName, setValue: props.setEnvironmentName }}
                    add={props.onAddConnection}
                    error={props.connectionError}
                />
            )}
        </SettingsGroup>
    );
}
