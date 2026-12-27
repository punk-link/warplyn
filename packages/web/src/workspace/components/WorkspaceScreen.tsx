import { WorkspaceScreenArticle } from "./screen/WorkspaceScreenArticle.js";
import { WorkspaceScreenAssistant } from "./screen/WorkspaceScreenAssistant.js";
import { WorkspaceScreenLibrary } from "./screen/WorkspaceScreenLibrary.js";
import type { WorkspaceScreenSelection } from "./screen/contracts/workspace-screen-selection.js";
import type { WorkspaceScreenEnvironment } from "./screen/contracts/workspace-screen-environment.js";
import type { WorkspaceScreenActions } from "./screen/contracts/workspace-screen-actions.js";
import type { WorkspaceScreenContent } from "./screen/contracts/workspace-screen-content.js";
import type { AssistantSkillSummary } from "@skladno/shared";

import { useState } from "react";

import { EditorSkillContext } from "../editor/selection/editor-skill-context.js";


import { WorkspaceShell } from "./WorkspaceShell.js";


export function WorkspaceScreen(
    { content, actions, environment, selection }: {
        content: WorkspaceScreenContent;
        actions: WorkspaceScreenActions;
        environment: WorkspaceScreenEnvironment;
        selection: WorkspaceScreenSelection;
    }
) {
    const { layout } = content;
    const skillContext = useScreenEditorSkills(content, environment);

    return <EditorSkillContext.Provider value={skillContext}><WorkspaceShell
        layout={{
            focusMode: layout.focusMode,
            libraryCollapsed: layout.libraryCollapsed,
            setLibraryCollapsed: layout.setLibraryCollapsed,
            assistantCollapsed: layout.assistantCollapsed,
            setAssistantCollapsed: layout.setAssistantCollapsed,
            assistantOpenRequest: layout.assistantOpenRequest,
            libraryWidth: layout.libraryWidth,
            setLibraryWidth: layout.setLibraryWidth,
            assistantWidth: layout.assistantWidth,
            setAssistantWidth: layout.setAssistantWidth,
        }}
        content={{
            library: <WorkspaceScreenLibrary
                content={content}
                actions={actions}
                environment={environment} />,
            assistant: <WorkspaceScreenAssistant
                content={content}
                actions={actions}
                environment={environment}
                selection={selection} />,
            children: <WorkspaceScreenArticle
                content={content}
                actions={actions}
                environment={environment}
                selection={selection} />,

        }}
    />
    </EditorSkillContext.Provider>;
}


function useScreenEditorSkills(content: WorkspaceScreenContent, environment: WorkspaceScreenEnvironment) {
    const { workspace, layout, authorSkills } = content;
    const { loadAuthorSkills } = environment;
    const [prepared, setPrepared] = useState<{ articleId: string | undefined; skill: AssistantSkillSummary; immediate: boolean }>();

    return {
        skills: authorSkills,
        refresh: loadAuthorSkills,
        consume: () => setPrepared(undefined),
        immediate: prepared?.immediate,
        prepared: prepared?.articleId === workspace.selectedArticleId ? prepared?.skill : undefined,
        prepare: (skill: AssistantSkillSummary, immediate = false) => {
            setPrepared({ articleId: workspace.selectedArticleId, skill: { ...skill }, immediate });
            layout.setAssistantCollapsed(false);
        }
    };
}
