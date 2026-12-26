import type { DesktopTelemetryClient, GeneralSettings } from "@skladno/shared";
import { TelemetrySettingsGroup } from "../application/TelemetrySettingsGroup.js";
import { AppearanceSettings } from "./appearance/AppearanceSettings.js";
import { DateTimeSettings } from "./date-time/DateTimeSettings.js";


export function GeneralSettingsSection(
    {
        general,
        save,
        applyTheme,
        telemetry,
    }: {
        general: GeneralSettings;
        save: (next: GeneralSettings) => Promise<void>;
        applyTheme?: (theme: GeneralSettings["theme"]) => void;
        telemetry?: DesktopTelemetryClient;
    }
) {

    return (
        <>
            <AppearanceSettings general={general} save={save} applyTheme={applyTheme} />
            <DateTimeSettings general={general} save={save} />
            {telemetry && <TelemetrySettingsGroup client={telemetry} />}
        </>
    );
}
