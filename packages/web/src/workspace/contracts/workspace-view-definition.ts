import { type KeyBindingCommandId } from "@skladno/shared";
import type { MessageId } from "../../i18n/messages.js";
import type { WorkspaceView } from "../workspace-views.js";


export interface WorkspaceViewDefinition {
    id: WorkspaceView;
    label: MessageId;
    command: KeyBindingCommandId;
}
