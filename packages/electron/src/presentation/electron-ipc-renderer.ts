import {
    type ElectronCancelRequest,
    type ElectronInvokeRequest,
    type ElectronInvokeResult,
    type ElectronStreamEvent,
    type ElectronStreamRequest,
} from "@skladno/shared";


export interface ElectronIpcRenderer {
    invoke(channel: string, request: ElectronInvokeRequest): Promise<ElectronInvokeResult>;
    send(channel: string, payload: ElectronStreamRequest | ElectronCancelRequest): void;
    on(channel: string, listener: (event: unknown, payload: ElectronStreamEvent) => void): void;
    removeListener(channel: string, listener: (event: unknown, payload: ElectronStreamEvent) => void): void;
}
