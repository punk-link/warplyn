import { RevisionDialogPreview } from "./RevisionDialogPreview.js";
import { PreviewNavigation } from "./PreviewNavigation.js";
import { FeedbackPreview } from "./FeedbackPreview.js";
import { ControlsPreview } from "./ControlsPreview.js";
import { WorkspacePreview } from "./WorkspacePreview.js";
import { useIntl } from "react-intl";
import { useState } from "react";


import type { WorkspaceView } from "../workspace/workspace-views.js";


export function UiLanguagePreview() {
    const intl = useIntl();
    const [view, setView] = useState<WorkspaceView>("write");
    const [dialogOpen, setDialogOpen] = useState(false);
    const [checked, setChecked] = useState(true);

    return (
        <main className="min-h-screen bg-canvas p-4 text-ink sm:p-8">
            <header className="mx-auto mb-8 max-w-6xl">
                <p className="text-xs font-semibold uppercase tracking-overline text-muted">
                    {intl.formatMessage({ id: "preview.developerReference" })}
                </p>
                <h1 className="mt-2 text-3xl font-semibold">{intl.formatMessage({ id: "preview.uILanguagePreview" })}</h1>
                <p className="mt-2 max-w-2xl text-sm text-muted">
                    {intl.formatMessage({ id: "preview.liveExamplesRenderedWithWarplynsShared" })}
                </p>
            </header>
            <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]">
                <PreviewNavigation />
                <div className="min-w-0 space-y-6">
                    <WorkspacePreview
                        view={view}
                        setView={setView}
                        checked={checked}
                        setChecked={setChecked}
                        openDialog={() => setDialogOpen(true)} />

                    <ControlsPreview checked={checked} setChecked={setChecked} />

                    <FeedbackPreview openDialog={() => setDialogOpen(true)} />
                </div>
            </div>
            <RevisionDialogPreview dialogOpen={dialogOpen} close={() => setDialogOpen(false)} />
        </main>
    );
}
