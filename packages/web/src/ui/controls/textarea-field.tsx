import { type TextareaHTMLAttributes } from "react";
import type { ControlState } from "../contracts/control-state.js";
import { joinClassNames } from "./join-class-names.js";
import { controlStateClasses } from "./control-state-classes.js";


export function TextareaField(
    {
        className,
        state = "default",
        variant = "default",
        ...props
    }: TextareaHTMLAttributes<HTMLTextAreaElement> & {
        state?: ControlState;
        variant?: "default" | "inline";
    }
) {
    return (
        <textarea
            {...props}
            className={joinClassNames(
                variant === "inline"
                    ? "block w-full resize-none border-0 bg-transparent p-0 [field-sizing:content] [font:inherit] text-inherit " +
                          "focus:outline-none"
                    : "min-h-10 w-full rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-normal " +
                          "leading-5 text-ink placeholder:text-muted",
                controlStateClasses[state],
                className,
            )}
        />
    );
}
