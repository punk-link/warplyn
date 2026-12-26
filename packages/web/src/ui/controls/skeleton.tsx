import { useIntl } from "react-intl";
import { joinClassNames } from "./join-class-names.js";


export function Skeleton({ className, label }: { className?: string; label?: string }) {
    const intl = useIntl();
    return (
        <div
            className={joinClassNames("animate-pulse rounded-control bg-surface motion-reduce:animate-none", className)}
            role="status"
            aria-label={label ?? intl.formatMessage({ id: "ui.loading" })}
        />
    );
}
