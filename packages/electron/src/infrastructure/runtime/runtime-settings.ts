


export interface RuntimeSettings {
    spelling?: { preloadLanguages: string[] };
    backupDirectory?: string;
    updateNetworkAccess?: boolean;
    automaticUpdateChecks?: boolean;
    includePrereleaseUpdates?: boolean;
    lastUpdateCheckAt?: string;
    stagedUpdateVersion?: string;
    priorVersion?: string;
    recoverySnapshotPath?: string;
    startupSuccess?: boolean;
    pendingRestore?: {
        stagedSnapshotPath: string;
        recoverySnapshotPath: string;
        phase: "ready" | "applied";
    };
    telemetry?:
    | { consent: "denied" }
    | { consent: "granted"; installationId: string };
}
