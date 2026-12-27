import type { Dispatch, SetStateAction } from "react";
import type { IntlShape } from "react-intl";
import type { ApplicationSettingsSnapshot, DesktopSettingsClient } from "@skladno/shared";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";


export interface AiSettingsControllerInput {
    client: EditorialWorkspaceClient;
    intl: IntlShape;
    settings: ApplicationSettingsSnapshot | undefined;
    desktopSettings: DesktopSettingsClient | undefined;
    setSettings: Dispatch<SetStateAction<ApplicationSettingsSnapshot | undefined>>;
    setStatus: Dispatch<SetStateAction<string>>;
    aiSettingsOpen: boolean;
}

