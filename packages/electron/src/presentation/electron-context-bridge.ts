import { type ElectronApplicationBridge } from "@skladno/shared";


export interface ElectronContextBridge {
    exposeInMainWorld(name: string, api: ElectronApplicationBridge): void;
}
