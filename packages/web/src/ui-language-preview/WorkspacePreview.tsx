import { useIntl } from "react-intl";
import { Button, IconButton } from "../ui/primitives.js";
import { WorkspaceTabBar } from "../workspace/components/WorkspaceTabBar.js";
import type { WorkspaceView } from "../workspace/workspace-views.js";


export function WorkspacePreview(
    {
        view,
        setView,
        checked,
        setChecked,
        openDialog,
    }: {
        view: WorkspaceView;
        setView: (value: WorkspaceView) => void;
        checked: boolean;
        setChecked: (value: boolean) => void;
        openDialog: () => void;
    }
) {
    const intl = useIntl();

    return (
        <section id="workspace" className="overflow-hidden rounded-panel border border-border bg-surface">
            <div className="border-b border-border p-5">
                <p className="text-xs text-muted">
                    {intl.formatMessage({ id: "preview.articleUpdatedJustNow" }, { separator: " · " })}
                </p>
                <h2 className="mt-2 font-editor text-2xl">
                    {intl.formatMessage({ id: "preview.makeSpaceForTheImportantSentence" })}
                </h2>
                <p className="mt-1 text-xs text-muted">
                    {intl.formatMessage({ id: "preview.draftSavedLocally" }, { separator: " · " })}
                </p>
            </div>
            <WorkspaceTabBar
                view={view}
                setView={setView}
                badges={{
                    revisions: {
                        label: "3",
                        accessibleLabel: intl.formatMessage({ id: "preview.3Revisions" }),
                        tone: "default",
                    },
                }}
            />
            <WorkspacePreviewBody
                view={view}
                checked={checked}
                setChecked={setChecked}
                openDialog={openDialog} />
        </section>
    );
}


function WorkspacePreviewBody(
    {
        view,
        checked,
        setChecked,
        openDialog,
    }: {
        view: WorkspaceView;
        checked: boolean;
        setChecked: (value: boolean) => void;
        openDialog: () => void;
    }
) {
    const intl = useIntl();

    return (
        <div className="p-5">
            {view === "write" && (
                <p className="max-w-prose font-editor text-lg leading-8">
                    {intl.formatMessage({ id: "preview.goodWritingGivesEachIdeaEnough" })}
                </p>
            )}
            {view === "revisions" && (
                <p className="text-sm text-muted">
                    {intl.formatMessage({ id: "preview.threeRevisionsPreserveThisArticlesHistory" })}
                </p>
            )}
            {view === "proposal" && (
                <p className="text-sm text-muted">
                    {intl.formatMessage({ id: "preview.suggestedChangesWaitForTheAuthors" })}
                </p>
            )}
            {view === "fact-check" && (
                <p className="text-sm text-muted">
                    {intl.formatMessage({ id: "preview.claimsAndSourcesAppearHereFor" })}
                </p>
            )}
            {view === "translations" && (
                <p className="text-sm text-muted">
                    {intl.formatMessage({ id: "preview.translationsStayRecoverableAsSeparateArticles" })}
                </p>
            )}
            <WorkspacePreviewActions checked={checked} setChecked={setChecked} openDialog={openDialog} />
        </div>
    );
}


function WorkspacePreviewActions(
    {
        checked,
        setChecked,
        openDialog,
    }: {
        checked: boolean;
        setChecked: (value: boolean) => void;
        openDialog: () => void;
    }
) {
    const intl = useIntl();

    return (
        <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={openDialog}>{intl.formatMessage({ id: "preview.reviewChanges" })}</Button>
            <Button variant="secondary">{intl.formatMessage({ id: "preview.revisionHistory" })}</Button>
            <Button variant="quiet">{intl.formatMessage({ id: "preview.moreOptions" })}</Button>
            <Button variant="danger">{intl.formatMessage({ id: "preview.deleteDraft" })}</Button>
            <Button state="loading" loadingLabel={intl.formatMessage({ id: "preview.saving" })}>
                {intl.formatMessage({ id: "preview.save" })}
            </Button>
            <IconButton
                label={intl.formatMessage({ id: "preview.pinArticle" })}
                variant="toolbar"
                aria-pressed={checked}
                onClick={() => setChecked(!checked)}
            >
                ★
            </IconButton>
        </div>
    );
}
