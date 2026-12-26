import { type ButtonHTMLAttributes, type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";


export function Tab(
    {
        children,
        selected,
        ...props
    }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }>
) {
    return (
        <button
            {...props}
            className={joinClassNames(
                "relative min-h-9 shrink-0 border-b-2 border-transparent px-2 py-2 text-xs text-muted hover:text-ink",
                selected
                    ? "font-semibold text-brand after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-brand"
                    : undefined,
                props.className,
            )}
            role="tab"
            aria-selected={selected}
        >
            {children}
        </button>
    );
}
