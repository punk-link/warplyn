import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type DialogHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type PropsWithChildren, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { useIntl } from "react-intl";
import { ChevronDownIcon, StatusIcon } from "./icons.js";


export type ControlState = "default" | "loading" | "success" | "warning" | "error" | "outdated" | "conflicted";
export type Tone = "info" | "success" | "warning" | "error";


export function ActivityIndicator(
    { className = "", size = "default", tone = "default" }: {
        className?: string;
        size?: "small" | "default";
        tone?: "default" | "warning";
    }
) {
    const sizeClass = size === "small" ? "size-1.5" : "size-2";
    const toneClass = tone === "warning" ? "bg-warning" : "bg-brand shadow-status-glow";
    return <span
        aria-hidden="true"
        className={joinClassNames(sizeClass, "shrink-0 rounded-full motion-safe:animate-pulse", toneClass, className)} />;
}


const toneClasses: Record<Tone, string> = {
    info: "bg-info-soft text-info",
    success: "bg-success-soft text-success",
    warning: "bg-warning-soft text-warning",
    error: "bg-danger-soft text-danger",
};


export function getNotificationClasses(tone: Tone): string {
    return {
        info: "border-info bg-info-soft text-info",
        success: "border-success bg-success-soft text-success",
        warning: "border-warning bg-warning-soft text-warning",
        error: "border-danger bg-danger-soft text-danger",
    }[tone];
}


function joinClassNames(...names: (string | undefined)[]): string {
    return names.filter(Boolean).join(" ");
}


type TextActionProps = (AnchorHTMLAttributes<HTMLAnchorElement> & { as?: "a" }) | (ButtonHTMLAttributes<HTMLButtonElement> & { as: "button" });


export function TextAction({ as = "a", className, ...props }: TextActionProps) {
    const classes = joinClassNames("inline-flex min-h-9 items-center text-xs font-semibold text-brand underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand", as === "button" ? "cursor-pointer" : undefined, className);
    return as === "button"
        ? <button {...props as ButtonHTMLAttributes<HTMLButtonElement>} className={classes} />
        : <a {...props as AnchorHTMLAttributes<HTMLAnchorElement>} className={classes} />;
}


const controlStateClasses: Record<ControlState, string> = {
    default: "",
    loading: "relative cursor-progress opacity-75",
    success: "border-success",
    warning: "border-warning",
    error: "border-danger",
    outdated: "border-warning border-dashed",
    conflicted: "border-danger border-double",
};


const buttonVariantClasses = {
    primary: "border-transparent bg-brand text-on-brand hover:bg-brand-hover",
    secondary: "border-border bg-surface-raised text-brand hover:border-brand/45 hover:bg-brand-soft",
    quiet: "border-transparent bg-transparent text-muted hover:bg-brand-soft hover:text-brand",
    contextual: "border-current bg-transparent text-inherit hover:bg-current/10",
    "contextual-quiet": "border-transparent bg-transparent text-inherit hover:bg-current/10",
    danger: "border-danger bg-danger text-on-brand hover:bg-danger/90",
} as const;


export const Button = forwardRef<HTMLButtonElement, PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonVariantClasses; compact?: boolean; state?: ControlState; loadingLabel?: string }>>(
    function Button(props, ref) {
        const { children, className, variant = "primary", compact = true, state = "default", loadingLabel, disabled, ...buttonProps } = props;
        const intl = useIntl();
        const loading = state === "loading";

        return <button
            ref={ref}
            {...buttonProps}
            disabled={disabled || loading}
            className={joinClassNames((
                "self-center inline-flex min-h-9 items-center justify-center rounded-control border py-1.5 text-xs font-semibold leading-5 transition-colors " +
        "active:translate-y-px focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55"),
            compact ? "px-2" : "px-3",
            buttonVariantClasses[variant],
            controlStateClasses[state],
            className
            )}
            aria-busy={loading || buttonProps["aria-busy"]}>
            {loading ? <>
                <span className="invisible" aria-hidden="true">{children}</span>
                <ActivityIndicator className="absolute inset-0 m-auto" />
                <span className="sr-only" role="status">{loadingLabel ?? intl.formatMessage({ id: "ui.loading" })}</span>
            </> : children}
        </button>;
    }
);


const iconButtonVariantClasses = {
    default: "border-transparent text-brand hover:bg-brand-soft",
    secondary: buttonVariantClasses.secondary,
    quiet: `${buttonVariantClasses.quiet} aria-pressed:bg-brand-soft aria-pressed:text-brand`,
    danger: buttonVariantClasses.danger,
    "danger-quiet": "border-transparent text-muted hover:bg-danger-soft hover:text-danger",
    contextual: buttonVariantClasses["contextual-quiet"],
    toolbar: "border-transparent text-brand hover:bg-brand-soft aria-pressed:border-brand aria-pressed:bg-brand-soft aria-pressed:shadow-raised",
};


export const IconButton = forwardRef<HTMLButtonElement, PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement> & {
    label: string;
    variant?: keyof typeof iconButtonVariantClasses;
    round?: boolean;
}>>(
    function IconButton({ label, children, className, variant = "default", round = false, ...props }, ref) {
        return <button
            ref={ref}
            {...props}
            className={joinClassNames(
                "inline-grid size-9 place-items-center border p-0 transition-colors active:translate-y-px focus:outline-none " +
                "focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55",
                round ? "rounded-full" : "rounded-control",
                iconButtonVariantClasses[variant],
                className,
            )}
            aria-label={label}>
            {children}
        </button>;
    }
);


export const Field = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { state?: ControlState }>(
    function Field({ className, state = "default", ...props }, ref) {
        return <input
            ref={ref}
            {...props}
            className={joinClassNames(
                "min-h-10 w-full rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-normal " +
                "leading-5 text-ink placeholder:text-muted",
                controlStateClasses[state],
                className,
            )} />;
    }
);


export function TextareaField(
    { className, state = "default", variant = "default", ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & {
        state?: ControlState;
        variant?: "default" | "inline";
    }
) {
    return <textarea
        {...props}
        className={joinClassNames(
            variant === "inline"
                ? "block w-full resize-none border-0 bg-transparent p-0 [field-sizing:content] [font:inherit] text-inherit " +
                    "focus:outline-none"
                : "min-h-10 w-full rounded-control border border-border bg-surface-raised px-3 py-2 text-sm font-normal " +
                    "leading-5 text-ink placeholder:text-muted",
            controlStateClasses[state],
            className,
        )} />;
}


export function Select({ className, disabled, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
    return <span className={joinClassNames("relative block w-full", className)}>
        <select
            {...props}
            disabled={disabled}
            className={joinClassNames(
                "min-h-10 w-full appearance-none rounded-control border border-border bg-surface-raised px-3 py-2 " +
                    "pr-10 text-sm font-normal leading-5 text-ink " +
                    "transition-colors hover:border-brand/45 hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-55 " +
                    "[scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
                    "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong",
                className,
            )} />
        <ChevronDownIcon className={joinClassNames("pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted", disabled ? "opacity-55" : undefined)} />
    </span>;
}


export function Badge({ children, className, variant = "soft", compact = false, tone, ...props }: PropsWithChildren<HTMLAttributes<HTMLSpanElement> & { variant?: "soft" | "solid"; compact?: boolean; tone?: Tone }>) {
    return (
        <span
            {...props}
            className={joinClassNames(
                "inline-flex select-none items-center rounded-full font-semibold",
                variant === "solid" ? "bg-brand text-on-brand" : tone ? toneClasses[tone] : "bg-brand-soft text-brand",
                compact ? "size-4 shrink-0 justify-center p-0 text-badge" : "gap-1 px-2 py-0.5 text-xs leading-4",
                className,
            )}
        >
            {children}
        </span>
    );
}


export function Status({ label, children, className, compact = false, tone = "info" }: PropsWithChildren<{ label: string; className?: string; compact?: boolean; tone?: Tone }>) {
    return <div className={joinClassNames("flex gap-2 rounded-panel border border-border text-xs leading-5", compact ? "min-h-9 p-2" : "p-3", toneClasses[tone], className)} role="status">
        <StatusIcon tone={tone} className="mt-0.5 size-4 shrink-0" />
        <span>
            <strong>{label}</strong>{children}
        </span>
    </div>;
}


export function Banner({ children, tone = "info", className, role = "status", ...props }: PropsWithChildren<HTMLAttributes<HTMLDivElement> & { tone?: Tone }>) {
    return <div {...props} className={joinClassNames("flex gap-2 rounded-panel border border-border p-3 text-xs leading-5", toneClasses[tone], className)} role={role}>
        <StatusIcon tone={tone} className="mt-0.5 size-4 shrink-0" />{children}
    </div>;
}


export function TabList({ children, ...props }: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
    return <div {...props} className={joinClassNames("flex gap-2 overflow-x-auto border-b border-border", props.className)} role="tablist">{children}</div>;
}


export function Tab({ children, selected, ...props }: PropsWithChildren<ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }>) {
    return <button
        {...props}
        className={joinClassNames("relative min-h-9 shrink-0 border-b-2 border-transparent px-2 py-2 text-xs text-muted hover:text-ink", selected ? "font-semibold text-brand after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:bg-brand" : undefined, props.className)}
        role="tab"
        aria-selected={selected}>{children}
    </button>;
}


export function Progress({ value, label }: { value?: number; label: string }) {
    const safeValue = Math.max(0, Math.min(value ?? 0, 100));
    return <div
        className="h-2 overflow-hidden rounded-full bg-brand-soft"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={safeValue}>
        <span className="block h-full bg-brand transition-[width]" style={{ width: `${safeValue}%` }} />
    </div>;
}


export function Skeleton({ className, label }: { className?: string; label?: string }) {
    const intl = useIntl();
    return <div className={joinClassNames("animate-pulse rounded-control bg-surface motion-reduce:animate-none", className)} role="status" aria-label={label ?? intl.formatMessage({ id: "ui.loading" })} />;
}


export function EmptyState({ title, children, className }: PropsWithChildren<{ title: string; className?: string }>) {
    return <div className={joinClassNames("grid min-h-48 place-content-center justify-items-center gap-1 p-6 text-center", className)}>
        <p className="text-base font-medium text-muted">{title}</p>
        <div className="flex flex-col items-center gap-3 text-sm text-muted">{children}</div>
    </div>;
}


export const DisclosureRegion = forwardRef<HTMLDivElement, PropsWithChildren<HTMLAttributes<HTMLDivElement> & {
    expanded: boolean;
    duration?: "150" | "200";
    inertWhenCollapsed?: boolean;
    overflowVisibleWhenExpanded?: boolean;
}>>(
    function DisclosureRegion({ expanded, children, className = "", duration = "200", inertWhenCollapsed = true, overflowVisibleWhenExpanded = false, ...props }, ref) {
        return <div
            ref={ref}
            {...props}
            aria-hidden={!expanded}
            {...(!expanded && inertWhenCollapsed ? { inert: true } : {}) as Record<string, boolean>}
            className={joinClassNames(
                `grid transition-[grid-template-rows,opacity] ${duration === "150" ? "duration-150" : "duration-200"} ${duration === "200" ? "ease-out" : ""} motion-reduce:transition-none`,
                expanded ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0",
                className,
            )}>
            <div className={`min-h-0 ${overflowVisibleWhenExpanded && expanded ? "overflow-visible" : "overflow-hidden"}`}>{children}</div>
        </div>;
    }
);


export function Tooltip({ children, content }: { children: ReactNode; content: string }) {
    return <span className="group relative">{children}
        <span role="tooltip" className={("pointer-events-none absolute z-10 w-max max-w-64 translate-y-1 rounded-control bg-ink p-2 text-xs text-on-brand opacity-0 " +
            "transition-opacity group-hover:opacity-100 group-focus-within:opacity-100")}>{content}
        </span>
    </span>;
}


export function Diff(
    { removed, added, layout = "stacked", state = "pending", stripes = false }: {
        removed?: ReactNode;
        added?: ReactNode;
        layout?: "stacked" | "columns";
        state?: "pending" | "accepted" | "rejected";
        stripes?: boolean;
    }
) {
    const intl = useIntl();
    const removedContent = removed ?? <span className="italic text-muted">{intl.formatMessage({ id: "ui.noOriginal" })}</span>;
    const addedContent = added ?? <span className="italic text-muted">{intl.formatMessage({ id: "ui.noProposed" })}</span>;

    return (
        <div
            className={joinClassNames("grid gap-3", layout === "columns" ? "md:grid-cols-2" : undefined)}
            aria-label={intl.formatMessage({ id: "ui.proposedChange" })}>
            <del className={joinClassNames(
                `block min-w-0 whitespace-pre-wrap border border-border text-ink ${stripes
                    ? "bg-[repeating-linear-gradient(-45deg,var(--color-diff-removed)_0_6px,var(--color-diff-removed-stripe)_6px_12px)]"
                    : "bg-diff-removed"} p-3 no-underline`,
                state === "accepted" ? "opacity-55" : undefined
            )}>
                <strong className="mb-3 block font-ui text-micro uppercase tracking-overline text-danger">{intl.formatMessage({ id: "ui.original" })}</strong>
                {removedContent}
            </del>
            <ins className={joinClassNames(
                `block min-w-0 whitespace-pre-wrap border border-border text-ink ${stripes
                    ? "bg-[repeating-linear-gradient(-45deg,var(--color-diff-added)_0_6px,var(--color-diff-added-stripe)_6px_12px)]"
                    : "bg-diff-added"} p-3 no-underline`,
                state === "rejected" ? "opacity-55" : undefined
            )}>
                <strong className="mb-3 block font-ui text-micro uppercase tracking-overline text-success">{intl.formatMessage({ id: "ui.proposed" })}</strong>
                {addedContent}
            </ins>
        </div>
    );
}


export const Dialog = forwardRef<HTMLDialogElement, PropsWithChildren<DialogHTMLAttributes<HTMLDialogElement>>>(
    function Dialog({ children, ...props }, ref) {
        return <dialog ref={ref} {...props} className={joinClassNames("fixed inset-0 z-50 m-auto w-fit max-h-[calc(100dvh-2rem)] overflow-auto rounded-panel border border-border bg-surface-raised p-4 text-ink shadow-dialog", props.className)}>{children}</dialog>;
    }
);


export function Drawer({ children, ...props }: PropsWithChildren<HTMLAttributes<HTMLElement>>) {
    return <aside {...props} className={joinClassNames("border border-border bg-surface-raised shadow-raised", props.className)}>{children}</aside>;
}
