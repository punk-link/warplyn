import {
    type ElectronApplicationArguments,
    type ElectronApplicationMethod,
    type ElectronApplicationResult,
} from "@skladno/shared";

export type ElectronApplicationInvoke = <Method extends ElectronApplicationMethod>(
    method: Method,
    ...args: ElectronApplicationArguments<Method>
) => Promise<ElectronApplicationResult<Method>>;
