export interface DiagnosticsWriter {
    write(
        event:
            | "service.started"
            | "service.start_failed"
            | "service.shutdown_failed"
            | "request.failed"
            | "backup.failed"
            | "ai.stage_finished"
            | "ai.stage_failed",
        context?: Record<string, unknown>,
        error?: unknown,
    ): void;
}
