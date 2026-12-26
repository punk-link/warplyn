import { type AiConnection } from "@skladno/shared";


export function getCredentialSource(connection: AiConnection): AiConnection["credentialSource"] {
    if (connection.credentialSource)
        return connection.credentialSource;

    const legacy = connection as unknown as { environmentVariableName?: string };
    return { kind: "environment-variable", environmentVariableName: legacy.environmentVariableName ?? "" };
}


export function getCredentialSourceLabel(connection: AiConnection, managedLabel: string): string {
    const source = getCredentialSource(connection);
    return source.kind === "environment-variable" ? source.environmentVariableName : managedLabel;
}
