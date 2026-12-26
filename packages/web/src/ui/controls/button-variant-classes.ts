export const buttonVariantClasses = {
    primary: "border-transparent bg-brand text-on-brand hover:bg-brand-hover",
    secondary: "border-border bg-surface-raised text-brand hover:border-brand/45 hover:bg-brand-soft",
    quiet: "border-transparent bg-transparent text-muted hover:bg-brand-soft hover:text-brand",
    contextual: "border-current bg-transparent text-inherit hover:bg-current/10",
    "contextual-quiet": "border-transparent bg-transparent text-inherit hover:bg-current/10",
    danger: "border-danger bg-danger text-on-brand hover:bg-danger/90",
} as const;
