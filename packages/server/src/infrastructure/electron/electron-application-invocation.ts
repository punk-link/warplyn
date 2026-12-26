import type { InterfaceLocale } from "@skladno/shared";
import type { ApplicationServices } from "../../application/application-services.js";

export type ElectronApplicationInvocation = (
    args: readonly unknown[],
    services: ApplicationServices,
    now: () => string,
    onInterfaceLocaleChanged?: (locale: InterfaceLocale) => void,
) => unknown;
