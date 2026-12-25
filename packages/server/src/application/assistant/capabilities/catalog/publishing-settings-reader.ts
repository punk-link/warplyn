import type { PublishingSettings } from "@skladno/shared";


export interface PublishingSettingsReader {
    getSettings(): PublishingSettings;
}
