import { type AiConnection } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Button } from "../../../../ui/primitives.js";
import type { ConnectionActions } from "./contracts/connection-actions.js";
import { getCredentialSource } from "./connection-credential-source.js";


export function ConfiguredConnectionActions(
    {
        connection,
        actions,
    }: {
        connection: AiConnection;
        actions: ConnectionActions;
    }
) {
    const intl = useIntl();
    return (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {actions.requestRename &&
                (getCredentialSource(connection).kind !== "managed" || actions.canRenameManaged) && (
                <Button compact variant="quiet" onClick={() => actions.requestRename?.(connection)}>
                    {intl.formatMessage({ id: "settings.renameConnectionShort" })}
                </Button>
            )}
            <Button
                compact
                variant="quiet"
                onClick={() => actions.setActive(connection.id, connection.active === false)}
            >
                {intl.formatMessage(
                    {
                        id:
                        connection.active === false
                            ? "settings.activateConnectionShort"
                            : "settings.deactivateConnectionShort",
                    }
                )}
            </Button>
            <Button compact variant="quiet" onClick={() => actions.requestRemoval(connection)}>
                {intl.formatMessage({ id: "settings.removeConnectionShort" })}
            </Button>
        </div>
    );
}
