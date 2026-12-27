import { forwardRef, type InputHTMLAttributes } from "react";
import type { ControlState } from "../contracts/control-state.js";
import { joinClassNames } from "./join-class-names.js";
import { controlStateClasses } from "./control-state-classes.js";

export const Field = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { state?: ControlState }>(
    function Field({ className, state = "default", ...props }, ref) {
        return (
            <input
                ref={ref}
                {...props}
                className={joinClassNames(
                    "min-h-10 w-full rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-normal " +
                        "leading-5 text-ink placeholder:text-muted",
                    controlStateClasses[state],
                    className,
                )}
            />
        );
    },
);
