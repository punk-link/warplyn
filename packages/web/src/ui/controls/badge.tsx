import { type HTMLAttributes, type PropsWithChildren } from "react";
import type { Tone } from "../contracts/tone.js";
import { toneClasses } from "./tone-classes.js";
import { joinClassNames } from "./join-class-names.js";


export function Badge(
    {
        children,
        className,
        variant = "soft",
        compact = false,
        tone,
        ...props
    }: PropsWithChildren<
    HTMLAttributes<HTMLSpanElement> & { variant?: "soft" | "solid"; compact?: boolean; tone?: Tone }
    >
) {
    const softBackground = tone ? toneClasses[tone] : "bg-brand-soft text-brand";
    const background = variant === "solid" ? "bg-brand text-on-brand" : softBackground;

    return (
        <span
            {...props}
            className={joinClassNames(
                "inline-flex select-none items-center rounded-full font-semibold",
                background,
                compact ? "size-4 shrink-0 justify-center p-0 text-badge" : "gap-1 px-2 py-0.5 text-xs leading-4",
                className,
            )}
        >
            {children}
        </span>
    );
}
