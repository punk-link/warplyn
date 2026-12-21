import type { GeneralSettings } from "@skladno/shared";


export function getRequestTimeoutMs(timeout: GeneralSettings["assistantRequestTimeoutMinutes"]): number | undefined {
    return timeout === "unlimited" ? undefined : timeout * 60_000;
}
