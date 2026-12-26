import type { GeneralSettings } from "@skladno/shared";


export interface GeneralSettingProps {
    general: GeneralSettings;
    save: (next: GeneralSettings) => Promise<void>;
}

