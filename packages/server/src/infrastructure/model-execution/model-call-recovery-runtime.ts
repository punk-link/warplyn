export interface ModelCallRecoveryRuntime {
    now(): number;
    random(): number;
    sleep(milliseconds: number, signal: AbortSignal): Promise<void>;
}
