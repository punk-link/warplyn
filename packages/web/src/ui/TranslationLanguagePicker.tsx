import { useId, useRef, useState, type RefObject } from "react";
import { useIntl } from "react-intl";
import { articleLanguages, normalizeArticleLanguage } from "@skladno/shared";
import { Button } from "./primitives.js";
import { TranslationLanguageInput } from "./TranslationLanguageInput.js";
import { getDisplayLanguageName } from "../i18n/display-language-name.js";


export function TranslationLanguagePicker(
    {
        selected,
        sourceLanguage,
        change,
        existing = [],
    }: {
        selected: readonly string[];
        sourceLanguage: string;
        change: (languages: string[]) => void;
        existing?: readonly string[];
    }
) {
    const intl = useIntl();
    const hintId = useId();
    const input = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState("");
    const label = (language: string) => getDisplayLanguageName(language, intl.locale);

    const { options, target, canAdd } = getLanguageChoices(query, existing, [sourceLanguage, ...selected], label);
    const add = () => {
        if (!canAdd || !target)
            return;

        change([...selected, target]);
        setQuery("");
        input.current?.focus();
    };

    return (
        <div>
            <TranslationLanguageEntry
                input={input}
                hintId={hintId}
                query={query}
                options={options}
                setQuery={setQuery}
                canAdd={canAdd}
                add={add} />
            <p id={hintId} className="mt-2 text-xs text-muted">
                {intl.formatMessage({ id: "translationLanguages.entryHint" })}
            </p>
            {selected.length > 0 && (
                <SelectedTranslationLanguages
                    selected={selected}
                    existing={existing}
                    label={label}
                    remove={(language) => {
                        change(selected.filter((item) => item !== language));
                        input.current?.focus();
                    }}
                />
            )}
        </div>
    );
}


function getLanguageChoices(
    query: string,
    existing: readonly string[],
    excluded: readonly string[],
    label: (language: string) => string,
) {
    const candidates = [...new Set([...articleLanguages, ...existing])];
    const normalized = normalizeArticleLanguage(query);
    const matching = candidates.find(
        (language) => label(language).toLocaleLowerCase() === query.trim().toLocaleLowerCase(),
    );
    const target = matching ?? normalized;
    const canAdd = target && !excluded.some((language) => language.toLocaleLowerCase() === target.toLocaleLowerCase());

    return { options: candidates.filter((language) => !excluded.includes(language)).map(label), target, canAdd };
}


function SelectedTranslationLanguages(
    {
        selected,
        existing,
        label,
        remove,
    }: {
        selected: readonly string[];
        existing: readonly string[];
        label: (language: string) => string;
        remove: (language: string) => void;
    }
) {
    const intl = useIntl();

    return (
        <ul
            className={
                "mt-4 max-h-64 divide-y divide-border overflow-y-auto border-b border-border " +
                "[scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin] [&::-webkit-scrollbar]:w-2 " +
                "[&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border-strong"
            }
        >
            {selected.map(
                (language) => (
                    <li key={language} className="flex min-h-9 items-center justify-between gap-3 py-2.5 text-sm">
                        <span className="min-w-0 break-words text-sm text-ink">
                            {label(language)}
                            {existing.includes(language) && (
                                <span className="block text-xs text-muted">
                                    {intl.formatMessage({ id: "translationLanguages.existing" })}
                                </span>
                            )}
                        </span>
                        <Button
                            variant="quiet"
                            aria-label={intl.formatMessage(
                                { id: "translationLanguages.remove" },
                                { language: label(language) },
                            )}
                            onClick={() => remove(language)}
                        >
                            {intl.formatMessage({ id: "settings.remove" })}
                        </Button>
                    </li>
                )
            )}
        </ul>
    );
}


function TranslationLanguageEntry(
    {
        input,
        hintId,
        query,
        options,
        setQuery,
        canAdd,
        add,
    }: {
        input: RefObject<HTMLInputElement>;
        hintId: string;
        query: string;
        options: string[];
        setQuery: (value: string) => void;
        canAdd: string | boolean | undefined;
        add: () => void;
    }
) {
    const intl = useIntl();

    return <div className="flex items-end gap-2">
        <TranslationLanguageInput
            inputRef={input}
            label={intl.formatMessage({ id: "translationLanguages.search" })}
            placeholder={intl.formatMessage({ id: "translationLanguages.placeholder" })}
            describedBy={hintId}
            value={query}
            options={options}
            change={setQuery}
        />
        <Button
            className="self-end"
            variant="quiet"
            disabled={!canAdd}
            onClick={add}>
            {intl.formatMessage({ id: "translationLanguages.add" })}
        </Button>
    </div>;
}
