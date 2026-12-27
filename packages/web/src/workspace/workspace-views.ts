import { KEY_BINDING_COMMAND } from "@skladno/shared";
import type { WorkspaceViewDefinition } from "./contracts/workspace-view-definition.js";


export const workspaceViews = [
    "write",
    "proposal",
    "revisions",
    "fact-check",
    "translations",
] as const;


export const workspaceViewDefinitions: readonly WorkspaceViewDefinition[] = [
    { id: "write", label: "workspace.tabs.write", command: KEY_BINDING_COMMAND.VIEW_WRITE },
    { id: "revisions", label: "workspace.tabs.revisions", command: KEY_BINDING_COMMAND.VIEW_REVISIONS },
    { id: "fact-check", label: "workspace.tabs.factCheck", command: KEY_BINDING_COMMAND.VIEW_FACT_CHECK },
    { id: "translations", label: "workspace.tabs.translations", command: KEY_BINDING_COMMAND.VIEW_TRANSLATIONS },
];


export function isWorkspaceView(value: unknown): value is WorkspaceView {
    return typeof value === "string" && workspaceViews.includes(value as WorkspaceView);
}


export type { WorkspaceViewDefinition } from "./contracts/workspace-view-definition.js";

export type WorkspaceView = typeof workspaceViews[number];
