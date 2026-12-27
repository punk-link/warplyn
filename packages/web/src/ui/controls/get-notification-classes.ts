import type { Tone } from "../contracts/tone.js";


export function getNotificationClasses(tone: Tone): string {
    return {
        info: "border-info bg-info-soft text-info",
        success: "border-success bg-success-soft text-success",
        warning: "border-warning bg-warning-soft text-warning",
        error: "border-danger bg-danger-soft text-danger",
    }[tone];
}
