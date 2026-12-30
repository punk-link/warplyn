


import { useIntl } from "react-intl";


import { ArticleWorkspace } from "../ArticleWorkspace.js";


import { TelemetryInvitation } from "../application/TelemetryInvitation.js";


import type { WorkspaceScreenContent } from "./contracts/workspace-screen-content.js";
import type { WorkspaceScreenActions } from "./contracts/workspace-screen-actions.js";
import type { WorkspaceScreenEnvironment } from "./contracts/workspace-screen-environment.js";
import type { WorkspaceScreenSelection } from "./contracts/workspace-screen-selection.js";


export function WorkspaceScreenArticle(
    {
        content,
        actions,
        environment,
        selection,
    }: {
        content: WorkspaceScreenContent;
        actions: WorkspaceScreenActions;
        environment: WorkspaceScreenEnvironment;
        selection: WorkspaceScreenSelection;
    }
) {
    const { layout, workspace, assistant, editorial, revisions, publishing, articleFiles, generalSettings } = content;
    const { createBlank, runFactCheck, runTranslation, rejectTranslation } = actions;

    const { overlays, shortcutOverrides } = environment;
    const { assistantSelection, onSelectionChange } = selection;

    const intl = useIntl();


    return <>
        <TelemetryInvitation />
        <ArticleWorkspace state={{
            workspace,
            layout,
            editorial,
            revisions,
            publishing,
            articleFiles,
            generalSettings,
            requestActive: assistant.state === "streaming",
            translationGeneration: assistant.translatingLanguages && { languages: assistant.translatingLanguages },
            checkingClaimCount: assistant.state === "streaming" ? assistant.factCheckClaims?.length : undefined,
        }} actions={{
            createBlank,
            runFactCheck,
            runTranslation,
            rejectTranslation,
            shortcutOverrides,
            onSelectionChange,
            assistantSelection: assistantSelection?.invalidated ? undefined : assistantSelection?.preview,
            updateSuggestion: () => {
                if (editorial.base?.typography?.local)
                    void editorial.checkTypography();
                else
                    void assistant.request(
                        intl.formatMessage({ id: "views.updateSuggestionPrompt" }),
                        undefined,
                        undefined,
                        undefined,
                        true
                    );
            },
        }} />
        {overlays}
    </>;
}
