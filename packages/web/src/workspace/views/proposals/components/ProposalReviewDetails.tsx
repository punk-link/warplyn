import type { TextProposal } from "@skladno/shared";
import { useIntl } from "react-intl";
import { CloseIcon } from "../../../../ui/icons.js";
import { Banner, IconButton, Status } from "../../../../ui/primitives.js";
import { presentProposalReview } from "../present-proposal-review.js";
import { ProposalChangeDiff } from "./ProposalChangeDiff.js";


export function ProposalFallbackDiff(
    { review, reliable, stale, displayMode, highlight, stripes }: {
        review: TextProposal; reliable: boolean; stale: boolean; displayMode: "side-by-side" | "stacked"; highlight: boolean; stripes: boolean;
    }
) {
    const intl = useIntl();
    if (reliable && !stale)
        return null;

    return <div className="mt-4">
        {!reliable && <Banner className="mb-3" tone="warning">{intl.formatMessage({ id: "views.proposalFallback" })}</Banner>}
        <ProposalChangeDiff
            original={review.baseContent}
            proposed={review.proposedContent}
            layout={displayMode === "side-by-side" ? "columns" : "stacked"}
            highlight={highlight}
            stripes={stripes} />
    </div>;
}


export function ProposalWarnings(
    { warnings, dismissed, dismiss }: {
        warnings: ReturnType<typeof presentProposalReview>["warnings"]; dismissed: boolean; dismiss: () => void;
    }
) {
    const intl = useIntl();
    if (!warnings.length || dismissed)
        return null;

    return <div className="relative mb-4 text-warning">
        <Status label={intl.formatMessage({ id: "views.preservationWarnings" })} tone="warning">
            <ul className="mt-1 list-disc pl-4 pr-8">
                {warnings.map((warning) => <li key={warning}>{intl.formatMessage({ id: `views.warning.${warning}` as never })}</li>)}
            </ul>
        </Status>
        <IconButton
            variant="contextual"
            className="absolute right-2 top-2"
            label={intl.formatMessage({ id: "views.dismissPreservationWarnings" })}
            onClick={dismiss}>
            <CloseIcon className="size-4" />
        </IconButton>
    </div>;
}
