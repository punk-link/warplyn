import { type AiConnection } from "@skladno/shared";


export interface ConnectionActions {
    setActive(id: string, active: boolean): void;
    requestRename?: (connection: AiConnection) => void;
    requestRemoval(connection: AiConnection): void;
    canRenameManaged?: boolean;
}
