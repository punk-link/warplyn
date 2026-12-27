import { type AiConnection } from "@skladno/shared";
import { useIntl } from "react-intl";
import type { ConnectionActions } from "./contracts/connection-actions.js";
import { ConfiguredConnectionCard } from "./ConfiguredConnectionCard.js";


export function ConfiguredConnections(
    {
        connections,
        actions,
    }: {
        connections: AiConnection[];
        actions: ConnectionActions;
    }
) {
    const intl = useIntl();
    if (!connections.length)
        return null;

    return (
        <div className="mt-5 mb-6">
            <h3 className="text-sm font-semibold">{intl.formatMessage({ id: "settings.configuredConnections" })}</h3>
            <p className="mt-1 text-sm leading-5 text-muted">
                {intl.formatMessage({ id: "settings.configuredConnectionsHint" })}
            </p>
            <div className="mt-4 divide-y divide-border border-y border-border">
                {connections
                    .filter((connection): connection is AiConnection => Boolean(connection))
                    .map(
                        (connection) => (
                            <ConfiguredConnectionCard key={connection.id} connection={connection} actions={actions} />
                        )
                    )}
            </div>
        </div>
    );
}
