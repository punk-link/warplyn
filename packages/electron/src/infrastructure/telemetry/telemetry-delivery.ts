import { type TelemetryEvent } from "@skladno/shared";


export interface TelemetryDelivery {
    readonly supported: boolean;
    capture(event: TelemetryEvent, installationId: string): boolean;
    start(installationId: string): void;
    suspend(): void;
    stop(): void;
}
