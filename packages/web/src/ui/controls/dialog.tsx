import { forwardRef, type DialogHTMLAttributes, type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";

export const Dialog = forwardRef<HTMLDialogElement, PropsWithChildren<DialogHTMLAttributes<HTMLDialogElement>>>(
    function Dialog({ children, ...props }, ref) {
        return (
            <dialog
                ref={ref}
                {...props}
                className={joinClassNames(
                    "fixed inset-0 z-50 m-auto w-fit max-h-[calc(100dvh-2rem)] overflow-auto rounded-panel border border-border " +
                        "bg-surface-raised p-4 text-ink shadow-dialog",
                    props.className,
                )}
            >
                {children}
            </dialog>
        );
    },
);
