import { type AiConnection } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Badge } from "../../../../ui/primitives.js";
import { getConnectionProviderMessage } from "./connection-provider-message.js";
import { getCredentialSourceLabel } from "./connection-credential-source.js";


export function ConfiguredConnectionIdentity({ connection }: { connection: AiConnection }) {
    const intl = useIntl();
    return (
        <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium">{connection.label}</p>
                {connection.active !== false && (
                    <Badge className="shrink-0" role="status">
                        {intl.formatMessage({ id: "settings.activeConnectionShort" })}
                    </Badge>
                )}
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
                <span className="truncate">
                    {getCredentialSourceLabel(connection, intl.formatMessage({ id: "settings.managedCredential" }))}
                </span>
                <span className="shrink-0">
                    {intl.formatMessage({ id: getConnectionProviderMessage(connection.provider) })}
                </span>
            </div>
        </div>
    );
}
