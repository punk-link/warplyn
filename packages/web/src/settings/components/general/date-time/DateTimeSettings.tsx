import { isDateFormatPreference, isTimeFormatPreference, isTimeZonePreference, type GeneralSettings } from "@skladno/shared";
import { useIntl } from "react-intl";
import { formatDate, formatDateTime, formatTime, formatTimeZoneLabel, getSystemTimeZone, getTimeZoneOptions } from "../../../../i18n/formatting.js";
import { Button, Select } from "../../../../ui/primitives.js";
import { SettingRow } from "../../SettingRow.js";
import type { GeneralSettingProps } from "../contracts/general-setting-props.js";


export function DateTimeSettings({ general, save }: GeneralSettingProps) {
    const intl = useIntl();
    return <section className="mt-6 pt-6" aria-labelledby="settings-date-and-time">
        <h2 id="settings-date-and-time" className="text-base font-semibold">
            {intl.formatMessage({ id: "settings.dateAndTime" })}
        </h2>
        <p className="mt-1 text-sm leading-5 text-muted">
            {intl.formatMessage({ id: "settings.example" }, { value: formatExample(general) })}
        </p>
        <DateFormatSetting general={general} save={save} />
        <TimeFormatSetting general={general} save={save} />
        <TimeZoneSetting general={general} save={save} />
    </section>;
}


function formatExample(general: GeneralSettings): string {
    return formatDateTime(
        new Date(),
        general.interfaceLocale,
        general.dateFormat,
        general.timeFormat,
        general.timeZone,
    );
}


function formatSystemDateExample(general: GeneralSettings): string {
    return formatDate(new Date(), "system", general.timeZone);
}


function formatSystemTimeExample(general: GeneralSettings): string {
    return formatTime(new Date(), general.interfaceLocale, "system", general.timeZone);
}


function DateFormatSetting({ general, save }: GeneralSettingProps) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.dateFormat" })}
            hint={intl.formatMessage({ id: "settings.dateFormatHint" })}
            action={
                <Button
                    variant="quiet"
                    disabled={general.dateFormat === "system"}
                    onClick={() => void save({ ...general, dateFormat: "system" })}
                >
                    {intl.formatMessage({ id: "settings.resetDateFormat" })}
                </Button>
            }
        >
            <Select
                value={general.dateFormat}
                onChange={(event) => {
                    const value = event.target.value;
                    if (isDateFormatPreference(value))
                        void save({ ...general, dateFormat: value });
                }}
            >
                <option value="system">
                    {intl.formatMessage(
                        { id: "settings.systemDateFormat" },
                        { value: formatSystemDateExample(general) },
                    )}
                </option>
                <option value="day-first">{intl.formatMessage({ id: "settings.dayFirstSlash" })}</option>
                <option value="day-first-dots">{intl.formatMessage({ id: "settings.dayFirstDots" })}</option>
                <option value="month-first">{intl.formatMessage({ id: "settings.monthFirstSlash" })}</option>
                <option value="iso">{intl.formatMessage({ id: "settings.isoDate" })}</option>
            </Select>
        </SettingRow>
    );
}


function TimeFormatSetting({ general, save }: GeneralSettingProps) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.timeFormat" })}
            hint={intl.formatMessage({ id: "settings.timeFormatHint" })}
            action={
                <Button
                    variant="quiet"
                    disabled={general.timeFormat === "system"}
                    onClick={() => void save({ ...general, timeFormat: "system" })}
                >
                    {intl.formatMessage({ id: "settings.resetTimeFormat" })}
                </Button>
            }
        >
            <Select
                value={general.timeFormat}
                onChange={(event) => {
                    const value = event.target.value;
                    if (isTimeFormatPreference(value))
                        void save({ ...general, timeFormat: value });
                }}
            >
                <option value="system">
                    {intl.formatMessage(
                        { id: "settings.systemTimeFormat" },
                        { value: formatSystemTimeExample(general) },
                    )}
                </option>
                <option value="12-hour">{intl.formatMessage({ id: "settings.twelveHour" })}</option>
                <option value="24-hour">{intl.formatMessage({ id: "settings.twentyFourHour" })}</option>
            </Select>
        </SettingRow>
    );
}


function TimeZoneSetting({ general, save }: GeneralSettingProps) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.timeZone" })}
            hint={intl.formatMessage({ id: "settings.timeZoneHint" })}
            action={
                <Button
                    variant="quiet"
                    disabled={general.timeZone === "system"}
                    onClick={() => void save({ ...general, timeZone: "system" })}
                >
                    {intl.formatMessage({ id: "settings.resetTimeZone" })}
                </Button>
            }
        >
            <Select
                value={general.timeZone}
                onChange={(event) => {
                    const value = event.target.value;
                    if (isTimeZonePreference(value))
                        void save({ ...general, timeZone: value });
                }}
            >
                <option value="system">
                    {intl.formatMessage(
                        { id: "settings.systemTimeZone" },
                        {
                            timeZone: getSystemTimeZone()
                                ? formatTimeZoneLabel(getSystemTimeZone()!)
                                : intl.formatMessage({ id: "settings.localTimeZone" }),
                        },
                    )}
                </option>
                {getTimeZoneOptions(general.timeZone).map(
                    (timeZone) => (
                        <option key={timeZone.value} value={timeZone.value}>
                            {timeZone.label}
                        </option>
                    )
                )}
            </Select>
        </SettingRow>
    );
}

