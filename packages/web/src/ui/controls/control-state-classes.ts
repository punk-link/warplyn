import type { ControlState } from "../contracts/control-state.js";

export const controlStateClasses: Record<ControlState, string> = {
    default: "",
    loading: "relative cursor-progress opacity-75",
    success: "border-success",
    warning: "border-warning",
    error: "border-danger",
    outdated: "border-warning border-dashed",
    conflicted: "border-danger border-double",
};
