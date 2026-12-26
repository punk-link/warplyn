import { isTelemetryEvent, telemetrySchemaVersion, type TelemetryEvent } from "@skladno/shared";
import { randomUUID } from "node:crypto";


interface OutboundEvent {
    uuid: string;
    event: TelemetryEvent["kind"];
    distinct_id: string;
    properties: TelemetryEvent & {
        analyticsSource: "desktop";
        schemaVersion: number;
        appVersion: string;
        platform: string;
        architecture: string;
        osVersion: string;
        timestamp: string;
    };
}


export function createOutboundTelemetryEvent(event: TelemetryEvent, installationId: string, appVersion: string, osVersion: string): OutboundEvent | undefined {
    if (!isTelemetryEvent(event))
        return undefined;

    return {
        uuid: randomUUID(),
        event: event.kind,
        distinct_id: installationId,
        properties: {
            ...event,
            analyticsSource: "desktop",
            schemaVersion: telemetrySchemaVersion,
            appVersion,
            platform: process.platform,
            architecture: process.arch,
            osVersion,
            timestamp: new Date().toISOString(),
        },
    };
}


