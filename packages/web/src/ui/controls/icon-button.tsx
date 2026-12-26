import { forwardRef, type ButtonHTMLAttributes, type PropsWithChildren } from "react";
import { joinClassNames } from "./join-class-names.js";
import { buttonVariantClasses } from "./button-variant-classes.js";

const iconButtonVariantClasses = {
    default: "border-transparent text-brand hover:bg-brand-soft",
    secondary: buttonVariantClasses.secondary,
    quiet: `${buttonVariantClasses.quiet} aria-pressed:bg-brand-soft aria-pressed:text-brand`,
    danger: buttonVariantClasses.danger,
    "danger-quiet": "border-transparent text-muted hover:bg-danger-soft hover:text-danger",
    contextual: buttonVariantClasses["contextual-quiet"],
    toolbar:
        "border-transparent text-brand hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft " +
        "aria-pressed:shadow-raised",
};

export const IconButton = forwardRef<
    HTMLButtonElement,
    PropsWithChildren<
        ButtonHTMLAttributes<HTMLButtonElement> & {
            label: string;
            variant?: keyof typeof iconButtonVariantClasses;
            round?: boolean;
        }
    >
>(
    function IconButton({ label, children, className, variant = "default", round = false, ...props }, ref) {
        return (
            <button
                ref={ref}
                {...props}
                className={joinClassNames(
                    "inline-grid size-9 place-items-center border p-0 transition-colors active:translate-y-px focus:outline-none " +
                    "focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55",
                    round ? "rounded-full" : "rounded-control",
                    iconButtonVariantClasses[variant],
                    className,
                )}
                aria-label={label}
            >
                {children}
            </button>
        );
    }
);
