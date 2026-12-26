import { type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";


export function EmptyState({ title, children, className }: PropsWithChildren<{ title: string; className?: string }>) {
    return (
        <div
            className={joinClassNames(
                "grid min-h-48 place-content-center justify-items-center gap-1 p-6 text-center",
                className,
            )}
        >
            <p className="text-base font-medium text-muted">{title}</p>
            <div className="flex flex-col items-center gap-3 text-sm text-muted">{children}</div>
        </div>
    );
}
