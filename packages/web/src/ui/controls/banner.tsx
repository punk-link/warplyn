import { type HTMLAttributes, type PropsWithChildren } from "react";
import { StatusIcon } from "../icons.js";
import type { Tone } from "../contracts/tone.js";
import { toneClasses } from "./tone-classes.js";
import { joinClassNames } from "./join-class-names.js";


export function Banner(
    {
        children,
        tone = "info",
        className,
        role = "status",
        ...props
    }: PropsWithChildren<HTMLAttributes<HTMLDivElement> & { tone?: Tone }>
) {
    return (
        <div
            {...props}
            className={joinClassNames(
                "flex gap-2 rounded-panel border border-border p-3 text-xs leading-5",
                toneClasses[tone],
                className,
            )}
            role={role}
        >
            <StatusIcon tone={tone} className="mt-0.5 size-4 shrink-0" />
            {children}
        </div>
    );
}
