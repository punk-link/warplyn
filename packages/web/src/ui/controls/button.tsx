import { forwardRef, type ButtonHTMLAttributes, type PropsWithChildren } from "react";
import { useIntl } from "react-intl";
import { ActivityIndicator } from "../activity-indicator.js";
import type { ControlState } from "../contracts/control-state.js";
import { joinClassNames } from "./join-class-names.js";
import { controlStateClasses } from "./control-state-classes.js";
import { buttonVariantClasses } from "./button-variant-classes.js";

export const Button = forwardRef<
    HTMLButtonElement,
    PropsWithChildren<
        ButtonHTMLAttributes<HTMLButtonElement> & {
            variant?: keyof typeof buttonVariantClasses;
            compact?: boolean;
            state?: ControlState;
            loadingLabel?: string;
        }
    >
>(
    function Button(props, ref) {
        const {
            children,
            className,
            variant = "primary",
            compact = true,
            state = "default",
            loadingLabel,
            disabled,
            ...buttonProps
        } = props;
        const loading = state === "loading";

        return (
            <button
                ref={ref}
                {...buttonProps}
                disabled={disabled || loading}
                className={joinClassNames(
                    "self-center inline-flex min-h-9 items-center justify-center rounded-control border py-1.5 text-xs " +
                    "font-semibold leading-5 transition-colors " +
                    "active:translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-brand " +
                    "disabled:cursor-not-allowed disabled:opacity-55",
                    compact ? "px-2" : "px-3",
                    buttonVariantClasses[variant],
                    controlStateClasses[state],
                    className,
                )}
                aria-busy={loading || buttonProps["aria-busy"]}
            >
                <ButtonContent loading={loading} loadingLabel={loadingLabel}>{children}</ButtonContent>
            </button>
        );
    }
);


function ButtonContent({ loading, loadingLabel, children }: PropsWithChildren<{ loading: boolean; loadingLabel?: string }>) {
    const intl = useIntl();
    if (!loading)
        return children;

    return <>
        <span className="invisible" aria-hidden="true">{children}</span>
        <ActivityIndicator className="absolute inset-0 m-auto" />
        <span className="sr-only" role="status">
            {loadingLabel ?? intl.formatMessage({ id: "ui.loading" })}
        </span>
    </>;
}
