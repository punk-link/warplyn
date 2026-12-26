import { type ReactNode } from "react";
import { useIntl } from "react-intl";
import { joinClassNames } from "./join-class-names.js";


export function Diff(
    {
        removed,
        added,
        layout = "stacked",
        state = "pending",
        stripes = false,
    }: {
        removed?: ReactNode;
        added?: ReactNode;
        layout?: "stacked" | "columns";
        state?: "pending" | "accepted" | "rejected";
        stripes?: boolean;
    }
) {
    const intl = useIntl();
    const removedContent = removed ?? (
        <span className="italic text-muted">{intl.formatMessage({ id: "ui.noOriginal" })}</span>
    );
    const addedContent = added ?? (
        <span className="italic text-muted">{intl.formatMessage({ id: "ui.noProposed" })}</span>
    );

    return (
        <div
            className={joinClassNames("grid gap-3", layout === "columns" ? "md:grid-cols-2" : undefined)}
            aria-label={intl.formatMessage({ id: "ui.proposedChange" })}
        >
            <OriginalDiff removedContent={removedContent} state={state} stripes={stripes} />
            <ProposedDiff addedContent={addedContent} state={state} stripes={stripes} />
        </div>
    );
}


function OriginalDiff({ removedContent, state, stripes }: { removedContent: ReactNode; state: "pending" | "accepted" | "rejected"; stripes: boolean }) {
    const intl = useIntl();

    return <del
        className={joinClassNames(
            `block min-w-0 whitespace-pre-wrap border border-border text-ink ${
                stripes
                    ? "bg-[repeating-linear-gradient(-45deg,var(--color-diff-removed)_0_6px,var(--color-diff-removed-stripe)_6px_12px)]"
                    : "bg-diff-removed"
            } p-3 no-underline`,
            state === "accepted" ? "opacity-55" : undefined,
        )}
    >
        <strong className="mb-3 block font-ui text-micro uppercase tracking-overline text-danger">
            {intl.formatMessage({ id: "ui.original" })}
        </strong>
        {removedContent}
    </del>;
}


function ProposedDiff({ addedContent, state, stripes }: { addedContent: ReactNode; state: "pending" | "accepted" | "rejected"; stripes: boolean }) {
    const intl = useIntl();

    return <ins
        className={joinClassNames(
            `block min-w-0 whitespace-pre-wrap border border-border text-ink ${
                stripes
                    ? "bg-[repeating-linear-gradient(-45deg,var(--color-diff-added)_0_6px,var(--color-diff-added-stripe)_6px_12px)]"
                    : "bg-diff-added"
            } p-3 no-underline`,
            state === "rejected" ? "opacity-55" : undefined,
        )}
    >
        <strong className="mb-3 block font-ui text-micro uppercase tracking-overline text-success">
            {intl.formatMessage({ id: "ui.proposed" })}
        </strong>
        {addedContent}
    </ins>;
}
