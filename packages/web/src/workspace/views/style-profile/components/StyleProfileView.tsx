import type { StyleProfileViewData } from "../contracts/style-profile-view-data.js";
import type { StyleProfileViewActions } from "../contracts/style-profile-view-actions.js";
import { useStyleProfileWorkflow } from "../state/hooks/use-style-profile-workflow.js";
import { StyleProfileHeader } from "./StyleProfileHeader.js";
import { StyleProfilePanels } from "./StyleProfilePanels.js";
import { StyleProfileDialogs } from "./StyleProfileDialogs.js";


export function StyleProfileView({ data, actions }: { data: StyleProfileViewData; actions: StyleProfileViewActions }) {
    const workflow = useStyleProfileWorkflow(data, actions);
    const selectableRevisions = (data.revisions ?? [])
        .map((revision, index) => ({ revision, number: index + 1 }))
        .sort((left, right) => right.revision.createdAt.localeCompare(left.revision.createdAt));
    return (
        <div className="mx-auto w-full min-w-0 max-w-3xl">
            <StyleProfileHeader
                corpus={data.corpus}
                rebuilt={workflow.rebuilt}
                pendingAction={workflow.pendingAction}
                rebuild={workflow.rebuild}
            />
            <StyleProfilePanels
                data={data}
                actions={actions}
                workflow={workflow}
                revisions={selectableRevisions} />
            <StyleProfileDialogs
                data={{ ...workflow.confirmations.data, revisions: selectableRevisions }}
                actions={workflow.confirmations.actions}
            />
        </div>
    );
}
