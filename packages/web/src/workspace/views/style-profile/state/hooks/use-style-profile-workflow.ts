import { useState } from "react";
import type { StyleProfileViewData } from "../../contracts/style-profile-view-data.js";
import type { StyleProfileViewActions } from "../../contracts/style-profile-view-actions.js";
import { useStyleSampleEditor } from "./use-style-sample-editor.js";
import { useStyleProfileGuidance } from "./use-style-profile-guidance.js";
import { useStyleProfileConfirmations } from "./use-style-profile-confirmations.js";


export function useStyleProfileWorkflow(data: StyleProfileViewData, actions: StyleProfileViewActions) {
    const { rebuild, remove, snapshotArticleRevision = async () => undefined } = actions;
    const [pendingAction, setPendingAction] = useState<string>();
    const [rebuilt, setRebuilt] = useState(false);
    const run = (action: string, operation: () => Promise<unknown>, onSuccess?: () => void) => {
        setPendingAction(action);
        void operation()
            .then(
                () => onSuccess?.(),
                () => undefined,
            )
            .then(() => setPendingAction(undefined));
    };
    const sources = useStyleSampleEditor(actions.add, run);
    const guidance = useStyleProfileGuidance(data.corpus?.rules, data.articleId, actions, run);
    const confirmations = useStyleProfileConfirmations(data.articleId, remove, snapshotArticleRevision, run);
    const saveTypography = async (nextRules: import("@skladno/shared").TypographyRule[]) => {
        setPendingAction("typography");
        try {
            await actions.typography?.save(nextRules);
        } finally {
            setPendingAction(undefined);
        }
    };

    return {
        pendingAction,
        rebuilt,
        sources,
        guidance,
        confirmations,
        saveTypography,
        rebuild: () => run("rebuild", rebuild, () => setRebuilt(true)),
        setIncluded: (id: string, included: boolean) => run(`include:${id}`, () => actions.setIncluded(id, included)),
    };
}


export type StyleProfileWorkflow = ReturnType<typeof useStyleProfileWorkflow>;
