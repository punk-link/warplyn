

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
        className={[sizeClass, "shrink-0 rounded-full motion-safe:animate-pulse", toneClass, className].filter(Boolean).join(" ")} />;
}
