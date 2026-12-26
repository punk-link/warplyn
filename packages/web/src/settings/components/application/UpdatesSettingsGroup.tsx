import { UpdateNetworkSettings } from "./updates/UpdateNetworkSettings.js";
import { UpdateActions } from "./updates/UpdateActions.js";
import type { DesktopUpdateClient, DesktopUpdateState } from "@skladno/shared";
import { useEffect, useState } from "react";
import { useIntl, type IntlShape } from "react-intl";
import { ActivityIndicator, Badge } from "../../../ui/primitives.js";
import { NetworkPermissionDialog } from "../ai/NetworkPermissionDialog.js";
import { SettingRow, SettingsGroup } from "../SettingRow.js";


function isUpdateDetails(
    state: DesktopUpdateState,
): state is Extract<DesktopUpdateState, { kind: "available" | "downloading" | "ready" }> {
    return state.kind === "available" || state.kind === "downloading" || state.kind === "ready";
}


function getUpdateStatus(state: DesktopUpdateState, intl: IntlShape): string {
    if (state.kind === "unsupported")
        return intl.formatMessage({ id: "settings.updatesUnavailable" });

    if (!state.networkAccess)
        return intl.formatMessage({ id: "settings.updatesNetworkAccessRequired" });

    if (state.kind === "checking")
        return intl.formatMessage({ id: "settings.updatesChecking" });

    if (state.kind === "failed")
        return intl.formatMessage({ id: `settings.updatesError.${state.error}` });

    if (state.kind === "downloading")
        return intl.formatMessage({ id: "status.updateDownloading" });

    if (state.kind === "ready" && state.installsOnNextLaunch)
        return intl.formatMessage({ id: "status.windowsUpdateReady" });

    if (isUpdateDetails(state))
        return intl.formatMessage({ id: "settings.updatesAvailable" }, { version: state.version });

    return intl.formatMessage({ id: "settings.updatesCurrent" });
}


function UnavailableUpdates({ intl }: { intl: IntlShape }) {
    return (
        <SettingsGroup label={intl.formatMessage({ id: "settings.updates" })}>
            <SettingRow
                headingLevel={3}
                label={intl.formatMessage({ id: "settings.updateStatus" })}
                hint={intl.formatMessage({ id: "settings.updateStatusUnavailableHint" })}
                status={intl.formatMessage({ id: "settings.updatesUnavailable" })}
            >
                <span />
            </SettingRow>
        </SettingsGroup>
    );
}


export function UpdatesSettingsGroup(
    {
        client,
        desktop,
    }: {
        client: DesktopUpdateClient | undefined;
        desktop: boolean;
    }
) {
    const intl = useIntl();
    const [state, setState] = useState<DesktopUpdateState>();
    const [networkPermissionOpen, setNetworkPermissionOpen] = useState(false);

    useEffect(
        () => {
            if (!client)
                return;

            void client
                .getState()
                .then(setState)
                .catch(() => undefined);
            return client.subscribe(setState);
        },
        [client]
    );

    if (!desktop || !client)
        return desktop ? <UnavailableUpdates intl={intl} /> : null;

    if (!state)
        return null;

    const status = getUpdateStatus(state, intl);

    return (
        <SettingsGroup label={intl.formatMessage({ id: "settings.updates" })}>
            <UpdateNetworkSettings
                client={client}
                state={state}
                intl={intl}
                onRequestPermission={() => setNetworkPermissionOpen(true)}
                onState={setState}
            />
            <UpdateStatusSetting
                client={client}
                state={state}
                status={status}
                onState={setState} />
            <NetworkPermissionDialog
                client={client}
                open={networkPermissionOpen}
                onClose={() => setNetworkPermissionOpen(false)}
                onState={setState}
                intl={intl}
            />
        </SettingsGroup>
    );
}


function UpdateStatusSetting(
    {
        client,
        state,
        status,
        onState,
    }: {
        client: DesktopUpdateClient;
        state: DesktopUpdateState;
        status: string;
        onState: (state: DesktopUpdateState) => void;
    }
) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.updateStatus" })}
            hint={intl.formatMessage({ id: "settings.updateStatusHint" }, { version: state.currentVersion })}
            status={
                <span className="inline-flex items-center gap-2">
                    {(state.kind === "checking" || state.kind === "downloading") && <ActivityIndicator />}
                    {status}
                </span>
            }
            fullWidthAction
            action={
                <>
                    {state.installsOnNextLaunch && isUpdateDetails(state) && (
                        <p className="mb-3 text-sm text-muted">
                            {intl.formatMessage({ id: "settings.windowsUpdateDownloadHint" })}
                        </p>
                    )}
                    {isUpdateDetails(state) && <UpdateReleaseSummary state={state} />}
                    <UpdateActions
                        client={client}
                        state={state}
                        status={status}
                        details={isUpdateDetails(state)}
                        onState={onState}
                        intl={intl}
                    />
                </>
            }
        >
            <span />
        </SettingRow>
    );
}


function UpdateReleaseSummary(
    {
        state,
    }: {
        state: Extract<DesktopUpdateState, { kind: "available" | "downloading" | "ready" }>;
    }
) {
    const intl = useIntl();

    return (
        <section className="mb-3 min-w-0 border-l border-border-strong pl-4" aria-labelledby="settings-update-changes">
            {state.security && (
                <Badge tone="warning" className="mb-2">
                    {intl.formatMessage({ id: "settings.securityUpdate" })}
                </Badge>
            )}
            <h3 id="settings-update-changes" className="text-sm font-semibold">
                {intl.formatMessage({ id: "settings.updateChanges" }, { version: state.version })}
            </h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-muted">
                {state.summary || intl.formatMessage({ id: "settings.updateChangesUnavailable" })}
            </p>
        </section>
    );
}
