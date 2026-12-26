import type { DesktopUpdateClient, DesktopUpdateState } from "@skladno/shared";
import type { IntlShape } from "react-intl";
import { SwitchIndicator } from "../../../../ui/SwitchIndicator.js";
import { SettingRow } from "../../SettingRow.js";


export function UpdateNetworkSettings(
    {
        client,
        state,
        intl,
        onRequestPermission,
        onState,
    }: {
        client: DesktopUpdateClient;
        state: DesktopUpdateState;
        intl: IntlShape;
        onRequestPermission: () => void;
        onState: (state: DesktopUpdateState) => void;
    }
) {
    return (
        <>
            <UpdatePreference
                hint={intl.formatMessage({ id: "settings.updateNetworkAccessHint" })}
                label={intl.formatMessage({ id: "settings.updateNetworkAccess" })}
                checked={state.networkAccess}
                intl={intl}
                onClick={() =>
                    state.networkAccess ? void client.setNetworkAccess(false).then(onState) : onRequestPermission()
                } />
            {state.networkAccess && (
                <UpdatePreference
                    hint={intl.formatMessage({ id: "settings.automaticUpdatesHint" })}
                    label={intl.formatMessage({ id: "settings.automaticUpdates" })}
                    checked={state.automaticChecks}
                    intl={intl}
                    onClick={() => void client.setAutomaticChecks(!state.automaticChecks).then(onState)} />
            )}
            {state.networkAccess && (
                <UpdatePreference
                    hint={intl.formatMessage({ id: "settings.includePrereleaseUpdatesHint" })}
                    label={intl.formatMessage({ id: "settings.includePrereleaseUpdates" })}
                    checked={state.includePrereleases}
                    intl={intl}
                    onClick={() => void client.setIncludePrereleases(!state.includePrereleases).then(onState)} />
            )}
        </>
    );
}


function UpdateSwitch(
    {
        label,
        checked,
        onClick,
        intl,
    }: {
        label: string;
        checked: boolean;
        onClick: () => void;
        intl: IntlShape;
    }
) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            className={
                "group inline-flex min-h-9 appearance-none items-center gap-2 border-0 bg-transparent px-0 py-1 text-xs font-semibold text-ink " +
                "hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            }
            onClick={onClick}
        >
            <SwitchIndicator checked={checked} />
            <span>{intl.formatMessage({ id: checked ? "settings.on" : "settings.off" })}</span>
        </button>
    );
}


function UpdatePreference({ label, hint, checked, onClick, intl }: { label: string; hint: string; checked: boolean; onClick: () => void; intl: IntlShape }) {
    return <SettingRow headingLevel={3} label={label} hint={hint}>
        <UpdateSwitch
            label={label}
            checked={checked}
            onClick={onClick}
            intl={intl} />
    </SettingRow>;
}
