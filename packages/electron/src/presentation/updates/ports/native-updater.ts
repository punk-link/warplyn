


export interface NativeUpdater {
    setFeedURL(options: { url: string }): void;
    checkForUpdates(): void;
    quitAndInstall(): void | Promise<void>;
    prepareApply?(): Promise<void>;
    cancelDownload?(): void;
    restoreDownloaded?(url: string): Promise<boolean>;
    on(event: "update-downloaded" | "error", listener: () => void): void;
}
