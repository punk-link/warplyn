import { isThemePreference, type GeneralSettings } from "@skladno/shared";
import { useIntl } from "react-intl";
import { catalogByLocale, installedLocaleCatalogs } from "../../../../i18n/catalogs.js";
import { SwitchIndicator } from "../../../../ui/SwitchIndicator.js";
import { Button, Select } from "../../../../ui/primitives.js";
import { SettingRow } from "../../SettingRow.js";
import type { GeneralSettingProps } from "../contracts/general-setting-props.js";


export function AppearanceSettings({ general, save, applyTheme }: GeneralSettingProps & { applyTheme?: (theme: GeneralSettings["theme"]) => void }) {
    const intl = useIntl();
    return <section aria-labelledby="settings-appearance-and-language">
        <h2 id="settings-appearance-and-language" className="mt-6 text-base font-semibold">
            {intl.formatMessage({ id: "settings.appearanceAndLanguage" })}
        </h2>
        <AppearanceSetting general={general} save={save} applyTheme={applyTheme} />
        <InterfaceLanguageSetting general={general} save={save} />
        <AnimationSetting general={general} save={save} />
        <ProposalDiffStripesSetting general={general} save={save} />
    </section>;
}


function isInterfaceLocale(value: string): value is GeneralSettings["interfaceLocale"] {
    return installedLocaleCatalogs.some((catalog) => catalog.code === value);
}


function AppearanceSetting(
    {
        general,
        save,
        applyTheme,
    }: GeneralSettingProps & { applyTheme?: (theme: GeneralSettings["theme"]) => void }
) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.preferredAppearance" })}
            hint={intl.formatMessage({ id: "settings.appearanceHint" })}
            action={
                <Button variant="quiet" onClick={() => applyTheme?.(general.theme)}>
                    {intl.formatMessage({ id: "settings.applyAppearance" })}
                </Button>
            }
        >
            <Select
                value={general.theme}
                onChange={(event) => {
                    const value = event.target.value;
                    if (isThemePreference(value))
                        void save({ ...general, theme: value });
                }}
            >
                <option value="system">{intl.formatMessage({ id: "settings.system" })}</option>
                <option value="light">{intl.formatMessage({ id: "settings.light" })}</option>
                <option value="dark">{intl.formatMessage({ id: "settings.dark" })}</option>
            </Select>
        </SettingRow>
    );
}


function InterfaceLanguageSetting({ general, save }: GeneralSettingProps) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.interfaceLanguage" })}
            hint={intl.formatMessage({ id: "settings.interfaceLanguageHint" })}
        >
            <Select
                value={catalogByLocale.has(general.interfaceLocale) ? general.interfaceLocale : "en"}
                disabled={installedLocaleCatalogs.length === 1}
                onChange={(event) => {
                    const value = event.target.value;
                    if (isInterfaceLocale(value))
                        void save({ ...general, interfaceLocale: value });
                }}
            >
                {installedLocaleCatalogs.map(
                    (catalog) => (
                        <option key={catalog.code} value={catalog.code}>
                            {catalog.nativeName === new Intl.DisplayNames(["en"], { type: "language" }).of(catalog.code)
                                ? catalog.nativeName
                                : `${catalog.nativeName} (${new Intl.DisplayNames(["en"], { type: "language" }).of(catalog.code) ?? catalog.code})`}
                        </option>
                    )
                )}
            </Select>
        </SettingRow>
    );
}


function AnimationSetting({ general, save }: GeneralSettingProps) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.animations" })}
            hint={intl.formatMessage({ id: "settings.animationsHint" })}
        >
            <button
                type="button"
                role="switch"
                aria-checked={general.animationsEnabled}
                aria-label={intl.formatMessage({ id: "settings.animations" })}
                className={
                    "group inline-flex min-h-9 appearance-none items-center gap-2 border-0 bg-transparent " +
                    "px-0 py-1 text-xs font-semibold text-ink " +
                    "hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                }
                onClick={() => void save({ ...general, animationsEnabled: !general.animationsEnabled })}
            >
                <SwitchIndicator checked={general.animationsEnabled} />
                <span>{intl.formatMessage({ id: general.animationsEnabled ? "settings.on" : "settings.off" })}</span>
            </button>
        </SettingRow>
    );
}


function ProposalDiffStripesSetting({ general, save }: GeneralSettingProps) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.proposalDiffStripes" })}
            hint={intl.formatMessage({ id: "settings.proposalDiffStripesHint" })}
        >
            <button
                type="button"
                role="switch"
                aria-checked={general.showProposalDiffStripes}
                aria-label={intl.formatMessage({ id: "settings.proposalDiffStripes" })}
                className={
                    "group inline-flex min-h-9 appearance-none items-center gap-2 border-0 bg-transparent " +
                    "px-0 py-1 text-xs font-semibold text-ink hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                }
                onClick={() => void save({ ...general, showProposalDiffStripes: !general.showProposalDiffStripes })}
            >
                <SwitchIndicator checked={general.showProposalDiffStripes} />
                <span>
                    {intl.formatMessage({ id: general.showProposalDiffStripes ? "settings.on" : "settings.off" })}
                </span>
            </button>
        </SettingRow>
    );
}

