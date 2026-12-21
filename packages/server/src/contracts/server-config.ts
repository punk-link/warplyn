export interface ServerConfig {
    host: string;
    port: number;
    webOrigin: string;
    /** Reserved for explicit server-side AI operations; never pass it to the UI. */
    aiApiKey?: string;
    aiModel: string;
    aiSessionContinuationEnabled: boolean;
    databasePath: string;
}
