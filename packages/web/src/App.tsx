import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import type { EditorialWorkspaceClient } from "./application/client.js";
import { createRendererApplicationClient, getDesktopShellClient, getDesktopUpdateClient } from "./application/desktop-client.js";
import { ApplicationScreens } from "./ApplicationScreens.js";
import type { ApplicationScreen } from "./contracts/application-screen.js";
import { I18nProvider } from "./i18n/I18nProvider.js";
import { NotificationProvider } from "./notifications/NotificationProvider.js";
import { useKeyBindingDispatcher } from "./key-bindings/KeyBindingProvider.js";
import { AutomaticBackups } from "./settings/recovery/backups/components/AutomaticBackups.js";
import { FirstRunUpdatePermission } from "./settings/FirstRunUpdatePermission.js";
import type { SettingsSection } from "./settings/settings-sections.js";
import { QuickStartDialog } from "./QuickStartDialog.js";
import { desktopShellCommands, resolveTheme, type KeyBindingOverrides, type ResolvedTheme, type ThemePreference } from "@skladno/shared";

const defaultClient = createRendererApplicationClient();
const quickStartCompletionKey = "skladno.quick-start.v1";


function hasUsableAiConnection(settings: Awaited<ReturnType<EditorialWorkspaceClient["getApplicationSettings"]>>): boolean {
    return settings.connections.some((connection) => connection.active !== false && connection.status === "connected");
}


function readSystemTheme(): ResolvedTheme {
    return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}


function useThemeAppearance(theme: ThemePreference): void {
    const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(readSystemTheme);

    useEffect(
        () => {
            if (typeof window === "undefined" || !window.matchMedia)
                return;

            const media = window.matchMedia("(prefers-color-scheme: dark)");
            const update = () => setSystemTheme(media.matches ? "dark" : "light");
            media.addEventListener?.("change", update);

            return () => media.removeEventListener?.("change", update);
        },
        []
    );

    useLayoutEffect(
        () => {
            const resolved = resolveTheme(theme, systemTheme);
            document.documentElement.dataset.theme = resolved;
            document.documentElement.style.colorScheme = resolved;
        },
        [systemTheme, theme]
    );
}


function useApplicationPreferences(
    client: EditorialWorkspaceClient,
    setQuickStartConnectionReady: (ready: boolean) => void
) {
    const [keyBindingOverrides, setKeyBindingOverrides] = useState<KeyBindingOverrides>();
    const [theme, setTheme] = useState<ThemePreference>("system");

    useEffect(
        () => {
            void client.getApplicationSettings().then(
                (settings) => {
                    setKeyBindingOverrides(settings.keyBindingOverrides);
                    setTheme(settings.general.theme);
                    document.documentElement.dataset.animations = settings.general.animationsEnabled === false ? "off" : "on";
                    setQuickStartConnectionReady(hasUsableAiConnection(settings));
                }
            ).catch(() => setQuickStartConnectionReady(false));
        },
        [client, setQuickStartConnectionReady]
    );

    return { keyBindingOverrides, setKeyBindingOverrides, theme, setTheme };
}


export function App({ client = defaultClient }: { client?: EditorialWorkspaceClient }) {
    const quickStart = useQuickStart(client);
    const { keyBindingOverrides, setKeyBindingOverrides, theme, setTheme } = useApplicationPreferences(client, quickStart.setConnectionReady);
    const desktopShell = getDesktopShellClient();
    const dispatcher = useKeyBindingDispatcher(keyBindingOverrides, desktopShell !== undefined);
    useThemeAppearance(theme);
    useDesktopShellBindings(desktopShell, dispatcher);
    const navigation = useApplicationNavigation(quickStart.show);
    const startWriting = () => {
        quickStart.close();
        navigation.actions.backToWorkspace();
    };

    return <I18nProvider client={client}>
        <NotificationProvider>
            <AutomaticBackups client={client} />
            <FirstRunUpdatePermission ready={!quickStart.open} />
            <ApplicationScreens
                context={{ client, screen: navigation.screen, settingsSection: navigation.settingsSection }}
                navigation={navigation.actions}
                bindings={{
                    dispatcher,
                    keyBindingOverrides: keyBindingOverrides ?? {},
                    onKeyBindingsUpdated: setKeyBindingOverrides,
                    onThemeApplied: setTheme,
                }}
                updates={navigation.updates}
            />
            {quickStart.open && quickStart.connectionReady !== undefined && (
                <QuickStartDialog
                    close={quickStart.close}
                    openModelSettings={navigation.actions.openModelSettings}
                    startWriting={startWriting} />
            )}
        </NotificationProvider>
    </I18nProvider>;
}


function useQuickStart(client: EditorialWorkspaceClient) {
    const [quickStartOpen, setQuickStartOpen] = useState(() => localStorage.getItem(quickStartCompletionKey) === null);

    const [quickStartConnectionReady, setQuickStartConnectionReady] = useState<boolean>();

    const refreshQuickStartConnection = useCallback(
        () => {
            setQuickStartConnectionReady(undefined);
            void client.getApplicationSettings().then(
                (settings) => setQuickStartConnectionReady(hasUsableAiConnection(settings)),
                () => setQuickStartConnectionReady(false),
            );
        },
        [client]
    );

    const closeQuickStart = () => {
        localStorage.setItem(quickStartCompletionKey, "complete");
        setQuickStartOpen(false);
    };

    const openQuickStart = () => {
        setQuickStartOpen(true);
        refreshQuickStartConnection();
    };

    return {
        open: quickStartOpen,
        connectionReady: quickStartConnectionReady,
        setConnectionReady: setQuickStartConnectionReady,
        show: openQuickStart,
        close: closeQuickStart,
    };
}


function useApplicationNavigation(openQuickStart: () => void) {
    const [screen, setScreen] = useState<ApplicationScreen>("editorial-workspace");

    const [settingsSection, setSettingsSection] = useState<SettingsSection>("general");

    const [focusUpdates, setFocusUpdates] = useState(false);

    const openModelSettings = () => {
        setSettingsSection("providers");
        setScreen("application-settings");
    };

    useEffect(
        () => {
            const openUpdates = () => {
                setFocusUpdates(true);
                setScreen("application-settings");
            };
            window.addEventListener("skladno:open-updates", openUpdates);
            return () => window.removeEventListener("skladno:open-updates", openUpdates);
        },
        []
    );

    return {
        screen,
        settingsSection,
        actions: {
            openSettings: () => {
                setSettingsSection("general");
                setScreen("application-settings");
            },
            openStyleProfile: () => setScreen("style-profile"),
            openModelSettings,
            openQuickStart,
            openSkillRecovery: () => {
                setSettingsSection("ai");
                setScreen("application-settings");
            },
            backToWorkspace: () => setScreen("editorial-workspace")
        },
        updates: { focusUpdates, onUpdatesFocused: () => setFocusUpdates(false) },
    };
}


function useDesktopShellBindings(desktopShell: ReturnType<typeof getDesktopShellClient>, dispatcher: ReturnType<typeof useKeyBindingDispatcher>) {
    useEffect(
        () => {
            void getDesktopUpdateClient()?.rendererReady();
        },
        []
    );

    useEffect(
        () => {
            if (!desktopShell)
                return;

            const unregister = desktopShellCommands.map((command) => dispatcher.register(command, () => desktopShell.execute(command)));
            return () => unregister.forEach((remove) => remove());
        },
        [desktopShell, dispatcher]
    );
}
