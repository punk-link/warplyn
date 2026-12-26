import { ELECTRON_APPLICATION_METHOD, type ElectronApplicationMethod } from "@skladno/shared";
import { type ElectronApplicationInvocation } from "./electron-application-invocation.js";

export const healthInvocations = {
    [ELECTRON_APPLICATION_METHOD.getHealth]: (_args, _services, now) => ({
        status: "ok",
        service: "skladno-local-service",
        timestamp: now(),
    }),
} satisfies Partial<Record<ElectronApplicationMethod, ElectronApplicationInvocation>>;
