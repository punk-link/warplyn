import type { Tone } from "../contracts/tone.js";

export const toneClasses: Record<Tone, string> = {
    info: "bg-info-soft text-info",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    error: "bg-danger-soft text-danger",
};
