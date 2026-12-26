import { defaultGeneralSettings, type GeneralSettings } from "@skladno/shared";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { skillCatalogFixture } from "../workspace/skill-catalog.test-fixture.js";

import type { EditorialWorkspaceClient } from "../../src/application/client.js";
import { I18nProvider } from "../../src/i18n/I18nProvider.js";
import { es } from "../../src/i18n/locales/es/index.js";
import { messages } from "../../src/i18n/messages.js";
import { getMessage } from "../i18n/test-message.js";
import { NotificationProvider } from "../../src/notifications/NotificationProvider.js";
import { ApplicationSettings } from "../../src/settings/ApplicationSettings.js";
import { resetApplicationSettingsTestEnvironment, settingsSnapshot } from "./ApplicationSettings.test-utils.js";


// Product scenario: settings.general-time-zone-preferences
// Product scenarios: cross-cutting.interface-locale-switching, settings.about-resources

describe(
    "ApplicationSettings general",
    () => {
        afterEach(resetApplicationSettingsTestEnvironment);

        it(
            "applies a saved interface language immediately and loads it again after remount",
            async () => {
                const user = userEvent.setup();
                let general = { ...defaultGeneralSettings };
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockImplementation(async () => ({ ...settingsSnapshot(), general })),
                    updateGeneralSettings: vi.fn().mockImplementation(
                        async (next: GeneralSettings) => {
                            general = next;
                            return next;
                        }
                    ),
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] }),
                } as unknown as EditorialWorkspaceClient;
                const fixture = <I18nProvider client={client}>
                    <NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider>
                </I18nProvider>;
                const rendered = render(fixture);
                const heading = await screen.findByText(messages["settings.interfaceLanguage"]);
                const select = heading.closest("section")?.querySelector("select") as HTMLSelectElement;
                await user.selectOptions(select, "es");
                await screen.findByText(es["settings.appearanceAndLanguage"]);
                expect(document.documentElement.lang).toBe("es");
                expect(general.interfaceLocale).toBe("es");
                rendered.unmount();
                render(fixture);
                await screen.findByText(es["settings.appearanceAndLanguage"]);
                expect(document.documentElement.lang).toBe("es");
                document.documentElement.lang = "en";
            }
        );

        it(
            "defaults animations on and applies the saved preference immediately",
            async () => {
                const user = userEvent.setup();
                const updateGeneralSettings = vi.fn().mockResolvedValue({ ...defaultGeneralSettings, animationsEnabled: false });
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] }),
                } as unknown as EditorialWorkspaceClient;
                render(
                    <IntlProvider locale="en" messages={messages}><NotificationProvider>
                        <ApplicationSettings client={client} back={vi.fn()} />
                    </NotificationProvider>
                    </IntlProvider>
                );
                const control = await screen.findByRole("switch", { name: "Animations" });
                expect(control.getAttribute("aria-checked")).toBe("true");
                await user.click(control);
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...defaultGeneralSettings, animationsEnabled: false }));
                expect(document.documentElement.dataset.animations).toBe("off");
                await user.click(control);
                await waitFor(() => expect(document.documentElement.dataset.animations).toBe("on"));
            }
        );

        it(
            "saves the proposal diff stripe preference",
            async () => {
                const user = userEvent.setup();
                const updateGeneralSettings = vi.fn().mockResolvedValue({ ...defaultGeneralSettings, showProposalDiffStripes: true });
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] }),
                } as unknown as EditorialWorkspaceClient;
                render(
                    <IntlProvider locale="en" messages={messages}><NotificationProvider>
                        <ApplicationSettings client={client} back={vi.fn()} />
                    </NotificationProvider>
                    </IntlProvider>
                );
                const control = await screen.findByRole("switch", { name: "Striped proposal changes" });
                expect(control.getAttribute("aria-checked")).toBe("false");
                await user.click(control);
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...defaultGeneralSettings, showProposalDiffStripes: true }));
            }
        );

        // Product scenario: settings.default-assistant-edit-mode
        it(
            "saves the default Assistant edit mode",
            async () => {
                const user = userEvent.setup();
                const updateGeneralSettings = vi.fn().mockResolvedValue({ ...defaultGeneralSettings, defaultAssistantEditMode: "direct" });
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                await screen.findByRole("button", { name: getMessage("settings.ai") });
                expect(screen.queryByRole("combobox", { name: getMessage("settings.defaultAssistantEditMode") })).toBeNull();
                await user.click(screen.getByRole("button", { name: getMessage("settings.ai") }));
                expect(screen.queryByRole("heading", { name: getMessage("settings.connections") })).toBeNull();
                const select = screen.getByRole("combobox", { name: getMessage("settings.defaultAssistantEditMode") });
                expect((select as HTMLSelectElement).value).toBe("review");
                expect(select.getAttribute("aria-describedby")).toBeTruthy();
                await user.selectOptions(select, "direct");
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...defaultGeneralSettings, defaultAssistantEditMode: "direct" }));
            }
        );

        // Product scenario: settings.assistant-request-timeout
        it(
            "defaults to two minutes and saves an accessible Assistant request time limit",
            async () => {
                const user = userEvent.setup();
                const updateGeneralSettings = vi.fn().mockResolvedValue({ ...defaultGeneralSettings, assistantRequestTimeoutMinutes: 5 });
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                await screen.findByRole("button", { name: getMessage("settings.ai") });
                expect(screen.queryByRole("combobox", { name: getMessage("settings.assistantRequestTimeout") })).toBeNull();
                await user.click(screen.getByRole("button", { name: getMessage("settings.ai") }));
                const select = screen.getByRole("combobox", { name: getMessage("settings.assistantRequestTimeout") });
                expect((select as HTMLSelectElement).value).toBe("2");
                expect([...select.querySelectorAll("option")].map((option) => option.value)).toEqual(["1", "2", "3", "5", "10", "15", "30", "unlimited"]);
                expect(select.getAttribute("aria-describedby")).toBeTruthy();
                await user.selectOptions(select, "5");
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...defaultGeneralSettings, assistantRequestTimeoutMinutes: 5 }));
                await user.selectOptions(select, "unlimited");
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenLastCalledWith({ ...defaultGeneralSettings, assistantRequestTimeoutMinutes: "unlimited" }));
            }
        );

        it(
            "provides a compact section selector and resets content scrolling",
            async () => {
                const user = userEvent.setup();
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                const navigation = await screen.findByRole("combobox", { name: getMessage("settings.navigation") });
                const content = screen.getByRole("heading", { name: getMessage("settings.general") }).closest("section");
                if (!content)
                    throw new Error("Settings content is missing");

                content.scrollTop = 120;
                await user.selectOptions(navigation, "general");
                expect(content.scrollTop).toBe(120);
                await user.selectOptions(navigation, "about");
                expect(content.scrollTop).toBe(0);
                expect(screen.getByRole("heading", { name: getMessage("settings.about") })).toBeTruthy();
                expect(screen.getByText(getMessage("settings.aboutDescription"))).toBeTruthy();
                const repository = "https://github.com/punk-link/warplyn";
                for (const [label, href] of [
                    ["settings.sourceCode", repository],
                    ["settings.reportProblem", `${repository}/issues`],
                    ["settings.mitLicense", `${repository}/blob/main/LICENSE`],
                    ["settings.documentation", "https://warplyn.com/docs/"],
                ] as const) {
                    const link = screen.getByRole("link", { name: getMessage(label) });
                    expect(link.getAttribute("href")).toBe(href);
                    expect(link.getAttribute("target")).toBe("_blank");
                    expect(link.getAttribute("rel")).toBe("noreferrer");
                }
            }
        );

        it(
            "persists the Editorial Assistant send-key preference",
            async () => {
                const user = userEvent.setup();
                const updateGeneralSettings = vi.fn().mockResolvedValue(defaultGeneralSettings);
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                await user.click(await screen.findByRole("button", { name: getMessage("settings.keyBindings") }));
                await user.selectOptions(screen.getByRole("combobox", { name: getMessage("settings.assistantSendMode") }), "ctrl-enter");
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...defaultGeneralSettings, assistantSendMode: "ctrl-enter" }));
            }
        );

        it(
            "persists an accessible explicit time-zone selection and previews it",
            async () => {
                const user = userEvent.setup();
                const updateGeneralSettings = vi.fn().mockResolvedValue(defaultGeneralSettings);
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                const heading = await screen.findByText("Time zone");
                const select = heading.closest("section")?.querySelector("select") as HTMLSelectElement;
                expect(screen.getByRole("heading", { name: "Date & time" })).toBeTruthy();
                expect(select).toBeTruthy();
                expect(select.getAttribute("aria-describedby")).toBeTruthy();
                expect([...select.options].map((option) => option.value)).toContain("UTC");
                const utcBuenosAiresPattern = /^\(UTC[+-]\d{2}:\d{2}\) Buenos Aires$/;
                expect([...select.options].find((option) => option.value === "America/Buenos_Aires")?.textContent).toMatch(utcBuenosAiresPattern);
                const examplePattern = /Example:/;
                expect(screen.getByText(examplePattern)).toBeTruthy();
                await user.selectOptions(select, "America/Buenos_Aires");
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...defaultGeneralSettings, timeZone: "America/Buenos_Aires" }));
                await user.click(screen.getByRole("button", { name: getMessage("settings.resetTimeZone") }));
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenLastCalledWith(defaultGeneralSettings));
            }
        );

        it(
            "offers system and explicit date formats and resets only the date preference",
            async () => {
                const user = userEvent.setup();
                const updateGeneralSettings = vi.fn().mockResolvedValue(defaultGeneralSettings);
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                const heading = await screen.findByText("Date format");
                const select = heading.closest("section")?.querySelector("select") as HTMLSelectElement;
                expect(select.getAttribute("aria-describedby")).toBeTruthy();
                expect([...select.options].map((option) => option.value)).toEqual(["system", "day-first", "day-first-dots", "month-first", "iso"]);
                const systemDateFormatPattern = /^System date format \(.+\)$/;
                expect(select.options[0]?.textContent).toMatch(systemDateFormatPattern);
                await user.selectOptions(select, "day-first-dots");
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...defaultGeneralSettings, dateFormat: "day-first-dots" }));
                const reset = screen.getByRole("button", { name: getMessage("settings.resetDateFormat") });
                expect((reset as HTMLButtonElement).disabled).toBe(false);
                await user.click(reset);
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenLastCalledWith(defaultGeneralSettings));
                expect((reset as HTMLButtonElement).disabled).toBe(true);
            }
        );

        it(
            "applies the selected appearance",
            async () => {
                const user = userEvent.setup();
                const general = { ...defaultGeneralSettings, theme: "dark" as const };
                const onThemeApplied = vi.fn();
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue({ ...settingsSnapshot(), general }),
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} onThemeApplied={onThemeApplied} /></NotificationProvider></IntlProvider>);
                await screen.findByText("Preferred appearance");
                await user.click(screen.getByRole("button", { name: getMessage("settings.applyAppearance") }));
                expect(onThemeApplied).toHaveBeenCalledWith("dark");
            }
        );

        it(
            "offers the installed interface languages",
            async () => {
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                const heading = await screen.findByText("Interface language");
                const select = heading.closest("section")?.querySelector("select") as HTMLSelectElement;
                expect(select.disabled).toBe(false);
                expect(Array.from(select.options, (option) => option.value)).toContain("es");
                expect(select.getAttribute("aria-describedby")).toBeTruthy();
            }
        );

        it(
            "resets an explicit time format without changing date or time-zone preferences",
            async () => {
                const user = userEvent.setup();
                const general = { ...defaultGeneralSettings, dateFormat: "day-first-dots" as const, timeFormat: "24-hour" as const, timeZone: "America/Buenos_Aires" };
                const updateGeneralSettings = vi.fn().mockResolvedValue(general);
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue({ ...settingsSnapshot(), general }),
                    updateGeneralSettings,
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                await screen.findByText("Time format");
                await user.click(screen.getByRole("button", { name: getMessage("settings.resetTimeFormat") }));
                await waitFor(() => expect(updateGeneralSettings).toHaveBeenCalledWith({ ...general, timeFormat: "system" }));
            }
        );

        it(
            "renders telemetry as an accessible switch and confirms its saved state",
            async () => {
                const user = userEvent.setup();
                const setTelemetryConsent = vi.fn().mockResolvedValue({ enabled: false, supported: true });
                window.skladnoTelemetry = { getTelemetryConsent: vi.fn().mockResolvedValue({ enabled: true, supported: true, installationId: "123e4567-e89b-42d3-a456-426614174000" }), setTelemetryConsent, beginTelemetryCapture: vi.fn(), captureTelemetry: vi.fn() };
                const client = {
                    listAssistantSkills: vi.fn().mockResolvedValue(skillCatalogFixture),
                    getApplicationSettings: vi.fn().mockResolvedValue(settingsSnapshot()),
                    getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] })
                } as unknown as EditorialWorkspaceClient;
                render(<IntlProvider locale="en" messages={messages}><NotificationProvider><ApplicationSettings client={client} back={vi.fn()} /></NotificationProvider></IntlProvider>);
                const toggle = await screen.findByRole("switch", { name: getMessage("settings.telemetry") });
                expect(toggle.getAttribute("aria-checked")).toBe("true");
                expect(screen.getByRole("button", { name: getMessage("settings.copyTelemetryIdentifier") })).toBeTruthy();
                toggle.focus();
                await user.keyboard(" ");
                await waitFor(() => expect(setTelemetryConsent).toHaveBeenCalledWith(false));
                expect(toggle.getAttribute("aria-checked")).toBe("false");
            }
        );
    }
);
