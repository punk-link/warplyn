import { Button, Field, TextareaField } from "../../../../ui/primitives.js";
import { useIntl } from "react-intl";
import type { useSpellingSettings } from "../../../hooks/use-spelling-settings.js";
import { SettingRow, SettingsGroup } from "../../SettingRow.js";


export function PersonalDictionarySettings(
    {
        spelling,
        words,
        wordsHintId,
    }: {
        spelling: ReturnType<typeof useSpellingSettings>;
        words: string[];
        wordsHintId: string;
    }
) {
    const intl = useIntl();
    const { snapshot } = spelling;

    return (
        <SettingsGroup className="mt-6 pt-6" label={intl.formatMessage({ id: "spelling.personal" })}>
            <div className="mt-4 border-l border-border-strong pl-4">
                <p className="mt-2 text-sm text-muted">
                    {intl.formatMessage({ id: "spelling.personalHint" })}
                    {snapshot?.personal.affectsSystem && <> {intl.formatMessage({ id: "spelling.systemHint" })}</>}
                </p>
                <AddPersonalWords spelling={spelling} wordsHintId={wordsHintId} />
                <SettingRow
                    className="border-none"
                    layout="stacked"
                    headingLevel={3}
                    label={intl.formatMessage({ id: "spelling.savedWords" })}
                    hint={intl.formatMessage({ id: "spelling.searchHint" })}
                >
                    <Field
                        aria-label={intl.formatMessage({ id: "spelling.search" })}
                        value={spelling.search}
                        onChange={(event) => spelling.setSearch(event.target.value)}
                        className="w-full"
                    />
                </SettingRow>
                <SavedPersonalWords spelling={spelling} words={words} />
                {!words.length && (
                    <p className="mt-2 text-sm text-muted">{intl.formatMessage({ id: "spelling.noWords" })}</p>
                )}
            </div>
        </SettingsGroup>
    );
}


function AddPersonalWords(
    {
        spelling,
        wordsHintId,
    }: {
        spelling: ReturnType<typeof useSpellingSettings>;
        wordsHintId: string;
    }
) {
    const intl = useIntl();
    const { snapshot, busy } = spelling;

    return (
        <section className="border-b border-border py-4">
            <h3 className="text-sm font-semibold">{intl.formatMessage({ id: "spelling.addWords" })}</h3>
            <TextareaField
                aria-label={intl.formatMessage({ id: "spelling.addWords" })}
                aria-describedby={wordsHintId}
                value={spelling.input}
                onChange={(event) => spelling.setInput(event.target.value)}
                disabled={busy}
                className="mt-4 min-h-24 w-full"
            />
            <div className="mt-3 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <Button
                    className="shrink-0"
                    variant="quiet"
                    disabled={busy || !snapshot || !spelling.input.trim()}
                    onClick={() => void spelling.addWords()}
                >
                    {intl.formatMessage({ id: "spelling.add" })}
                </Button>
                <p id={wordsHintId} className="min-w-0 flex-1 text-xs leading-5 text-muted">
                    {intl.formatMessage({ id: "spelling.wordsHint" })}
                </p>
            </div>
        </section>
    );
}


function SavedPersonalWords(
    {
        spelling,
        words,
    }: {
        spelling: ReturnType<typeof useSpellingSettings>;
        words: string[];
    }
) {
    const intl = useIntl();
    const { busy } = spelling;

    return (
        <ul
            className="max-h-64 divide-y divide-border overflow-y-auto border-b border-border"
            aria-label={intl.formatMessage({ id: "spelling.savedWords" })}
        >
            {words.map(
                (word) => (
                    <li key={word} className="flex min-h-9 items-center justify-between gap-3 py-2.5 text-sm">
                        <span className="min-w-0 break-words">{word}</span>
                        <Button
                            variant="quiet"
                            disabled={busy}
                            aria-label={intl.formatMessage({ id: "spelling.removeWord" }, { word })}
                            onClick={() => void spelling.removeWord(word)}
                        >
                            {intl.formatMessage({ id: "spelling.remove" })}
                        </Button>
                    </li>
                )
            )}
        </ul>
    );
}

