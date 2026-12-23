import type { ElectronStreamEvent } from "@skladno/shared";


export interface ElectronIpcMainEvent {
    sender: {
        send(channel: string, payload: ElectronStreamEvent): void;
    };
}
