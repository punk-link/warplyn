import { articleLanguages, normalizeArticleLanguage, normalizeWritingLanguage } from "@skladno/shared";
import { useId, useRef, useState, type RefObject } from "react";
import { useIntl } from "react-intl";
import { getDisplayLanguageName } from "../../../i18n/display-language-name.js";
import { ChevronDownIcon } from "../../../ui/icons.js";
import { handleStatusMenuKeyDown, openStatusMenu } from "./ArticleStatusBarMenu.js";
import { WritingLanguageDialog } from "./WritingLanguageDialog.js";


export function LanguageStatusControl(
    {
        language,
        setLanguage,
        open,
        onToggle,
        onOpen,
        onClose,
    }: {
        language: string;
        setLanguage: (language: string) => Promise<void>;
        open: boolean;
        onToggle: () => void;
        onOpen: () => void;
        onClose: () => void;
    }
) {
    const intl = useIntl();
    const trigger = useRef<HTMLButtonElement>(null);
    const menuId = useId();
    const [customOpen, setCustomOpen] = useState(false);
    const formatLanguage = (tag: string) => {
        const normalized = normalizeArticleLanguage(tag);
        if (!normalized || normalizeWritingLanguage(normalized) !== normalized)
            return tag;

        return getDisplayLanguageName(normalized, intl.locale);
    };


    async function selectLanguage(nextLanguage: string) {
        await setLanguage(nextLanguage);
        onClose();
        trigger.current?.focus();
    }


    return <div className="relative shrink-0">
        <WritingLanguageTrigger
            trigger={trigger}
            menuId={menuId}
            open={open}
            onToggle={onToggle}
            onOpen={onOpen}
            onClose={onClose}
            language={language}
            formatLanguage={formatLanguage} />
        {open && (
            <WritingLanguageMenu
                menuId={menuId}
                language={language}
                formatLanguage={formatLanguage}
                selectLanguage={selectLanguage}
                dismissAndFocus={() => {
                    onClose();
                    trigger.current?.focus();
                }}
                openCustom={() => {
                    onClose();
                    setCustomOpen(true);
                }} />
        )}
        {customOpen && (
            <WritingLanguageDialog save={setLanguage} close={() => {
                setCustomOpen(false);
                trigger.current?.focus();
            }} />
        )}
    </div>;
}


function WritingLanguageMenu(
    {
        menuId,
        language,
        formatLanguage,
        selectLanguage,
        dismissAndFocus,
        openCustom,
    }: {
        menuId: string;
        language: string;
        formatLanguage: (value: string) => string;
        selectLanguage: (value: string) => Promise<void>;
        dismissAndFocus: () => void;
        openCustom: () => void;
    }
) {
    const intl = useIntl();

    return <div
        id={menuId}
        className="absolute bottom-6 left-0 z-10 w-40 rounded-control border border-border bg-surface-raised p-1 shadow-raised"
        role="menu"
        aria-label={intl.formatMessage({ id: "articleHeader.sourceLanguage" })}
        onKeyDown={(event) => handleStatusMenuKeyDown(
            event,
            dismissAndFocus
        )}>
        {articleLanguages.map(
            (option) => (
                <button
                    key={option}
                    className="flex min-h-9 w-full items-center rounded-control px-2 text-left text-xs text-ink hover:bg-brand-soft focus:outline-none"
                    type="button"
                    role="menuitemradio"
                    aria-checked={option === language}
                    onClick={() => void selectLanguage(option)}>
                    {formatLanguage(option)}
                </button>
            )
        )}
        <button
            type="button"
            role="menuitem"
            className="flex min-h-9 w-full items-center rounded-control px-2 text-left text-xs text-ink hover:bg-brand-soft focus:outline-none"
            onClick={openCustom}>
            {intl.formatMessage({ id: "typography.otherLanguage" })}
        </button>
    </div>;
}


function WritingLanguageTrigger(
    {
        trigger,
        menuId,
        open,
        onToggle,
        onOpen,
        onClose,
        language,
        formatLanguage,
    }: Pick<Parameters<typeof LanguageStatusControl>[0], "open" | "onToggle" | "onOpen" | "onClose" | "language"> & {
        trigger: RefObject<HTMLButtonElement>;
        menuId: string;
        formatLanguage: (value: string) => string;
    }
) {
    const intl = useIntl();

    return <button
        data-focus-area-entry
        ref={trigger}
        className={("inline-flex h-6 items-center gap-1 rounded-control px-1.5 text-xs text-muted " +
                "hover:bg-brand-soft hover:text-brand focus:outline-none " +
                "focus-visible:ring-2 focus-visible:ring-brand")}
        type="button"
        aria-label={intl.formatMessage({ id: "articleHeader.sourceLanguage" })}
        aria-controls={open ? menuId : undefined}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={onToggle}
        onKeyDown={(event) => {
            if (event.key === "Escape")
                onClose();

            openStatusMenu(event, onOpen, menuId);
        }}>
        <span>{formatLanguage(language)}</span>
        <ChevronDownIcon className={`size-3 transition-transform ${open ? "rotate-180" : ""}`} />
    </button>;
}
