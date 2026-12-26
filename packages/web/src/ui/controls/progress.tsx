export function Progress({ value, label }: { value?: number; label: string }) {
    const safeValue = Math.max(0, Math.min(value ?? 0, 100));
    return (
        <div
            className="h-2 overflow-hidden rounded-full bg-brand-soft"
            role="progressbar"
            aria-label={label}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={safeValue}
        >
            <span className="block h-full bg-brand transition-[width]" style={{ width: `${safeValue}%` }} />
        </div>
    );
}
