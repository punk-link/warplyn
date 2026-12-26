import { useIntl } from "react-intl";
import { ActivityIndicator, Banner, Button, Diff, EmptyState, Progress, Skeleton, Status } from "../ui/primitives.js";


export function FeedbackPreview({ openDialog }: { openDialog: () => void }) {
    const intl = useIntl();

    return <section id="feedback" className="rounded-panel border border-border bg-surface p-5">
        <h2 className="text-base font-semibold">{intl.formatMessage({ id: "preview.feedbackAndReview" })}</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
            <Status label={intl.formatMessage({ id: "preview.saved" })} tone="success">
                {" · "}
                {intl.formatMessage({ id: "preview.yourDraftIsAvailableLocally" })}
            </Status>
            <Banner tone="warning" role="alert">
                {intl.formatMessage({ id: "preview.thisResultNeedsAnotherLookBefore" })}
            </Banner>
            <AssistantProgressPreview />
            <div className="grid gap-2 rounded-panel border border-border p-4">
                <Skeleton className="h-3 w-2/5" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-3/4" />
            </div>
            <Diff
                removed={intl.formatMessage({ id: "preview.theOriginalWordingIsLessDirect" })}
                added={intl.formatMessage({ id: "preview.theRevisedWordingIsClearAnd" })}
            />
            <div className="rounded-panel border border-border">
                <EmptyState title={intl.formatMessage({ id: "preview.noRevisionsYet" })}>
                    <span>{intl.formatMessage({ id: "preview.createACheckpointToPreserveThis" })}</span>
                    <Button variant="secondary">{intl.formatMessage({ id: "preview.createCheckpoint" })}</Button>
                </EmptyState>
            </div>
        </div>
        <Button className="mt-4" variant="secondary" onClick={openDialog}>
            {intl.formatMessage({ id: "preview.openConfirmationDialog" })}
        </Button>
    </section>;
}


function AssistantProgressPreview() {
    const intl = useIntl();

    return <div className="space-y-2 rounded-panel border border-border p-4">
        <div className="flex items-center gap-2 text-sm">
            <ActivityIndicator />
            {intl.formatMessage({ id: "preview.assistantIsPreparingSuggestions" })}
        </div>
        <Progress value={62} label={intl.formatMessage({ id: "preview.assistantProgress" })} />
    </div>;
}

