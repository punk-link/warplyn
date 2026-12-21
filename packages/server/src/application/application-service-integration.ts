import type { EditorialService } from "./editorial/editorial-service.js";
import type { TelemetryObserver } from "./telemetry/telemetry-observer.js";


export interface ApplicationServiceIntegration {
    editorial?: EditorialService;
    telemetry?: TelemetryObserver;
}
