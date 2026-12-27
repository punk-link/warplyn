import type { DesktopSpellingSnapshot } from "@skladno/shared";
import { useId, useState } from "react";
import { useIntl, type IntlShape } from "react-intl";
import { getDisplayLanguageName } from "../../../i18n/display-language-name.js";
import { ActivityIndicator, Button } from "../../../ui/primitives.js";
import { useSpellingSettings } from "../../hooks/use-spelling-settings.js";
import { DictionarySettings } from "./spelling/DictionarySettings.js";
import { PersonalDictionarySettings } from "./spelling/PersonalDictionarySettings.js";


export function SpellingSettingsSection() {
    const intl = useIntl();
    const spelling = useSpellingSettings();
    const { snapshot, busy } = spelling;
    const [languageSearch, setLanguageSearch] = useState("");
    const wordsHintId = useId();
    if (!spelling.available)
        return <p className="mt-6 text-sm text-muted">{intl.formatMessage({ id: "spelling.desktopOnly" })}</p>;

    const languages = getDictionaryLanguages(snapshot, languageSearch, intl);
    const words =
        snapshot?.personal.words.filter(
            (word) =>
                word.toLocaleLowerCase(intl.locale).includes(spelling.search.toLocaleLowerCase(intl.locale)),
        ) ?? [];

    return (
        <>
            <p className="mt-4 text-sm text-muted">{intl.formatMessage({ id: "spelling.localHint" })}</p>
            <p className="mt-3 text-sm" role="status">
                {(spelling.busy || spelling.status === "spelling.loading") && (
                    <ActivityIndicator className="mr-2 inline-block align-middle" />
                )}
                {intl.formatMessage({ id: spelling.status })}
            </p>
            {!snapshot && (
                <Button variant="quiet" disabled={busy} onClick={() => void spelling.retryLoad()}>
                    {intl.formatMessage({ id: "spelling.retry" })}
                </Button>
            )}
            <DictionarySettings
                spelling={spelling}
                languages={languages}
                languageSearch={languageSearch}
                setLanguageSearch={setLanguageSearch}
            />
            <PersonalDictionarySettings spelling={spelling} words={words} wordsHintId={wordsHintId} />
            <p className="mt-6 text-sm text-muted">{intl.formatMessage({ id: "spelling.persistenceHint" })}</p>
        </>
    );
}


function getDictionaryLanguages(snapshot: DesktopSpellingSnapshot | undefined, search: string, intl: IntlShape) {
    const query = search.trim().toLocaleLowerCase(intl.locale);
    return (snapshot?.dictionaries.supported ?? [])
        .map(
            (code) => ({
                code,
                label: intl.formatMessage(
                    { id: "spelling.languageVariant" },
                    { language: getDisplayLanguageName(code, intl.locale), code },
                ),
                downloaded: snapshot?.dictionaries.states[code] === "ready",
            })
        )
        .filter((language) => language.label.toLocaleLowerCase(intl.locale).includes(query))
        .sort(
            (left, right) =>
                Number(right.downloaded) - Number(left.downloaded) ||
                left.label.localeCompare(right.label, intl.locale),
        );
}
