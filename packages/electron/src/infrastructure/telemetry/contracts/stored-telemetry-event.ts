import { type TelemetryEvent } from "@skladno/shared";


export interface StoredTelemetryEvent {
    event: TelemetryEvent;
    queuedAt: number;
    appVersion?: string;
    uuid?: string;
}
