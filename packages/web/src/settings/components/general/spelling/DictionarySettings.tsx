import type { DictionaryState } from "@skladno/shared";

import type { MessageId } from "../../../../i18n/messages.js";
import { ActivityIndicator, Button, Field } from "../../../../ui/primitives.js";
import { useIntl } from "react-intl";
import type { useSpellingSettings } from "../../../hooks/use-spelling-settings.js";
import { SettingRow, SettingsGroup } from "../../SettingRow.js";

const stateMessages: Record<DictionaryState, MessageId> = {
    unverified: "spelling.unverified",
    preparing: "spelling.preparing",
    ready: "spelling.ready",
    failed: "spelling.failed",
    unloaded: "spelling.unloaded",
};


export function DictionarySettings(
    {
        spelling,
        languages,
        languageSearch,
        setLanguageSearch,
    }: {
        spelling: ReturnType<typeof useSpellingSettings>;
        languages: { code: string; label: string; downloaded: boolean }[];
        languageSearch: string;
        setLanguageSearch: (value: string) => void;
    }
) {
    const intl = useIntl();
    const { snapshot, busy } = spelling;

    return (
        <SettingsGroup className="mt-6 pt-6" label={intl.formatMessage({ id: "spelling.dictionaries" })}>
            <div className="mt-4 border-l border-border-strong pl-4">
                <SettingRow
                    className="border-none"
                    layout="stacked"
                    headingLevel={3}
                    label={intl.formatMessage({ id: "spelling.preload" })}
                    hint={intl.formatMessage({ id: "spelling.preloadHint" })}
                    action={
                        <Button
                            variant="quiet"
                            disabled={busy || !snapshot || !spelling.selected.length}
                            onClick={() => void spelling.prepare()}
                        >
                            {intl.formatMessage({ id: "spelling.download" })}
                        </Button>
                    }
                >
                    <DictionaryLanguageChoices
                        spelling={spelling}
                        languages={languages}
                        languageSearch={languageSearch}
                        setLanguageSearch={setLanguageSearch} />
                </SettingRow>
            </div>
        </SettingsGroup>
    );
}


function DictionaryLanguageOption(
    {
        language,
        label,
        downloaded,
        spelling,
    }: {
        language: string;
        label: string;
        downloaded: boolean;
        spelling: ReturnType<typeof useSpellingSettings>;
    }
) {
    const intl = useIntl();
    const { snapshot, busy } = spelling;

    return (
        <div key={language} className="flex min-h-9 items-center gap-2 py-2.5 text-sm">
            {downloaded ? (
                <span className="min-w-0 flex-1">{label}</span>
            ) : (
                <label className="flex min-w-0 flex-1 items-center gap-2">
                    <input
                        type="checkbox"
                        className="size-4 accent-brand"
                        disabled={snapshot?.dictionaries.states[language] === "preparing"}
                        checked={spelling.selected.includes(language)}
                        onChange={(event) =>
                            spelling.setSelected(
                                (current) =>
                                    event.target.checked
                                        ? [...current, language]
                                        : current.filter((item) => item !== language),
                            )
                        }
                    />
                    <span>{label}</span>
                </label>
            )}
            <DictionaryLanguageStatus spelling={spelling} language={language} />
            {downloaded && (
                <Button
                    variant="quiet"
                    disabled={busy}
                    aria-label={intl.formatMessage({ id: "spelling.unloadLanguage" }, { language: label })}
                    onClick={() => void spelling.unload(language)}
                >
                    {intl.formatMessage({ id: "spelling.unload" })}
                </Button>
            )}
        </div>
    );
}


function DictionaryLanguageChoices({ spelling, languages, languageSearch, setLanguageSearch }: Parameters<typeof DictionarySettings>[0]) {
    const intl = useIntl();
    const { snapshot, busy } = spelling;

    return <div>
        <label className="mb-3 block text-sm font-medium">
            {intl.formatMessage({ id: "spelling.filterLanguages" })}
            <Field
                type="search"
                value={languageSearch}
                onChange={(event) => setLanguageSearch(event.target.value)}
                className="mt-2 w-full"
            />
        </label>
        <fieldset
            disabled={busy}
            className="max-h-64 divide-y divide-border overflow-y-auto border-b border-border"
            aria-label={intl.formatMessage({ id: "spelling.dictionaries" })}
        >
            {languages.map(
                ({ code: language, label, downloaded }) => (
                    <DictionaryLanguageOption
                        key={language}
                        language={language}
                        label={label}
                        downloaded={downloaded}
                        spelling={spelling}
                    />
                )
            )}
        </fieldset>
        {snapshot && !languages.length && (
            <p className="mt-2 text-sm text-muted">
                {intl.formatMessage({ id: "spelling.noLanguages" })}
            </p>
        )}
    </div>;
}


function DictionaryLanguageStatus(
    {
        spelling,
        language,
    }: {
        spelling: Pick<ReturnType<typeof useSpellingSettings>, "snapshot" | "selected">;
        language: string;
    }
) {
    const intl = useIntl();
    const { snapshot } = spelling;

    return <span
        className="shrink-0 text-xs text-muted"
        role={spelling.selected.includes(language) ? "status" : undefined}
    >
        {snapshot?.dictionaries.states[language] === "preparing" && (
            <ActivityIndicator className="mr-2 inline-block align-middle" />
        )}
        {intl.formatMessage({ id: stateMessages[snapshot?.dictionaries.states[language] ?? "unverified"] })}
    </span>;
}
