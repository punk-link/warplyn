import { type PropsWithChildren } from "react";
import { StatusIcon } from "../icons.js";
import type { Tone } from "../contracts/tone.js";
import { toneClasses } from "./tone-classes.js";
import { joinClassNames } from "./join-class-names.js";


export function Status(
    {
        label,
        children,
        className,
        compact = false,
        tone = "info",
    }: PropsWithChildren<{ label: string; className?: string; compact?: boolean; tone?: Tone }>
) {
    return (
        <div
            className={joinClassNames(
                "flex gap-2 rounded-panel border border-border text-xs leading-5",
                compact ? "min-h-9 p-2" : "p-3",
                toneClasses[tone],
                className,
            )}
            role="status"
        >
            <StatusIcon tone={tone} className="mt-0.5 size-4 shrink-0" />
            <span>
                <strong>{label}</strong>
                {children}
            </span>
        </div>
    );
}
