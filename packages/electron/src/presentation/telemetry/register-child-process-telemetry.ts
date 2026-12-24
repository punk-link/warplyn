import { app } from "electron";
import type { createTelemetryOwner } from "../../infrastructure/telemetry/telemetry-owner.js";
import { createApplicationFailureEvent } from "./application-failure-telemetry.js";


export function registerChildProcessTelemetry(telemetry: ReturnType<typeof createTelemetryOwner> | undefined) {
    app.on(
        "child-process-gone",
        (_event, details) => {
            const failure = createApplicationFailureEvent("child_process", details.reason);
            if (failure)
                telemetry?.capture(failure);
        }
    );
}
