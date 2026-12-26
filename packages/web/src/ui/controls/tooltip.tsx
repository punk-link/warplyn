import { type ReactNode } from "react";


export function Tooltip({ children, content }: { children: ReactNode; content: string }) {
    return (
        <span className="group relative">
            {children}
            <span
                role="tooltip"
                className={
                    "pointer-events-none absolute z-10 w-max max-w-64 translate-y-1 rounded-control bg-ink p-2 text-xs text-on-brand opacity-0 " +
                    "transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                }
            >
                {content}
            </span>
        </span>
    );
}
