import { type AiConnection } from "@skladno/shared";
import type { ConnectionActions } from "./contracts/connection-actions.js";
import { ConfiguredConnectionIdentity } from "./ConfiguredConnectionIdentity.js";
import { ConfiguredConnectionActions } from "./ConfiguredConnectionActions.js";


export function ConfiguredConnectionCard(
    {
        connection,
        actions,
    }: {
        connection: AiConnection;
        actions: ConnectionActions;
    }
) {
    return (
        <div key={connection.id} className="flex flex-col gap-3 py-2.5 sm:flex-row sm:items-center">
            <ConfiguredConnectionIdentity connection={connection} />
            <ConfiguredConnectionActions connection={connection} actions={actions} />
        </div>
    );
}
