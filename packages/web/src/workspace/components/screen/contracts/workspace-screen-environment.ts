import type { KeyBindingOverrides } from "@skladno/shared";

import { type ReactNode } from "react";


import type { KeyBindingDispatcher } from "../../../../key-bindings/dispatcher.js";


export interface WorkspaceScreenEnvironment {
    dispatcher: KeyBindingDispatcher;
    shortcutOverrides: KeyBindingOverrides;
    hasUsableAiConnection: boolean | undefined;
    loadAuthorSkills: () => Promise<void>;
    overlays: ReactNode;
}
