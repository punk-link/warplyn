import type { DesktopTelemetryClient, TelemetryConsent } from "@skladno/shared";
import { useEffect, useState } from "react";
import { useIntl, type IntlShape } from "react-intl";
import { SwitchIndicator } from "../../../ui/SwitchIndicator.js";
import { SettingRow } from "../SettingRow.js";


export function TelemetrySettingsGroup({ client }: { client: DesktopTelemetryClient }) {
    const intl = useIntl();
    const [consent, setConsent] = useState<TelemetryConsent>();
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(
        () => {
            void client
                .getTelemetryConsent()
                .then(setConsent)
                .catch(() => setError(true));
        },
        [client]
    );

    const status = telemetryStatus(consent, error, intl);


    function toggleConsent() {
        const enabled = !consent?.enabled;
        setSaving(true);
        setError(false);
        void client
            .setTelemetryConsent(enabled)
            .then(setConsent)
            .catch(() => setError(true))
            .finally(() => setSaving(false));
    }


    return (
        <section className="mt-6 pt-6" aria-labelledby="settings-privacy-and-diagnostics">
            <h2 id="settings-privacy-and-diagnostics" className="text-base font-semibold">
                {intl.formatMessage({ id: "settings.privacyAndDiagnostics" })}
            </h2>
            <TelemetryConsentSetting
                consent={consent}
                saving={saving}
                toggle={toggleConsent}
                status={status} />
            {consent?.installationId && (
                <TelemetryIdentifierSetting consent={consent} copied={copied} setCopied={setCopied} />
            )}
            <TelemetryDisclosure />
        </section>
    );
}


function telemetryStatus(consent: TelemetryConsent | undefined, error: boolean, intl: IntlShape): string | undefined {
    if (error)
        return intl.formatMessage({ id: "settings.telemetrySaveFailed" });

    if (consent && !consent.supported)
        return intl.formatMessage({ id: "settings.telemetryUnavailable" });

    return undefined;
}


function TelemetryConsentSetting(
    {
        consent,
        saving,
        toggle,
        status,
    }: {
        consent: TelemetryConsent | undefined;
        saving: boolean;
        toggle: () => void;
        status: string | undefined;
    }
) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.telemetry" })}
            hint={intl.formatMessage({ id: "settings.telemetryHint" })}
            status={status}
        >
            <button
                type="button"
                role="switch"
                aria-checked={consent?.enabled ?? false}
                aria-label={intl.formatMessage({ id: "settings.telemetry" })}
                disabled={!consent || saving || (!consent.supported && !consent.enabled)}
                className={
                    "group inline-flex min-h-9 appearance-none items-center gap-2 border-0 bg-transparent px-0 py-1 text-xs font-semibold text-ink " +
                    "hover:text-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-55"
                }
                onClick={toggle}
            >
                <SwitchIndicator checked={consent?.enabled ?? false} />
                <span>
                    {consent?.enabled
                        ? intl.formatMessage({ id: "settings.on" })
                        : intl.formatMessage({ id: "settings.off" })}
                </span>
            </button>
        </SettingRow>
    );
}


function TelemetryIdentifierSetting(
    {
        consent,
        copied,
        setCopied,
    }: {
        consent: TelemetryConsent;
        copied: boolean;
        setCopied: (value: boolean) => void;
    }
) {
    const intl = useIntl();

    return (
        <SettingRow
            headingLevel={3}
            label={intl.formatMessage({ id: "settings.telemetryIdentifier" })}
            hint={intl.formatMessage({ id: "settings.telemetryIdentifierHint" })}
            status={copied ? intl.formatMessage({ id: "settings.telemetryIdentifierCopied" }) : undefined}
        >
            <div className="flex flex-wrap items-center gap-3">
                <code className="rounded bg-surface-raised px-2 py-1 text-xs text-ink">{consent.installationId}</code>
                <button
                    type="button"
                    className={
                        "min-h-9 rounded border border-border-strong px-3 text-xs font-semibold text-ink hover:border-brand " +
                        "hover:text-brand focus:outline-none " +
                        "focus-visible:ring-2 focus-visible:ring-brand"
                    }
                    onClick={() =>
                        void navigator.clipboard
                            .writeText(consent.installationId!)
                            .then(() => setCopied(true))
                            .catch(() => setCopied(false))
                    }
                >
                    {intl.formatMessage({ id: "settings.copyTelemetryIdentifier" })}
                </button>
            </div>
        </SettingRow>
    );
}


function TelemetryDisclosure() {
    const intl = useIntl();

    return <p className="mt-4 text-sm leading-5 text-muted">
        {intl.formatMessage({ id: "settings.telemetryDisclosure" })}{" "}
        <a
            className="text-brand underline"
            href="https://warplyn.com/docs/telemetry.html"
            target="_blank"
            rel="noreferrer"
        >
            {intl.formatMessage({ id: "settings.telemetryDetails" })}
        </a>
    </p>;
}
