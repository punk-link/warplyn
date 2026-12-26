import { KEY_BINDING_COMMAND, type KeyBindingOverrides } from "@skladno/shared";
import { useIntl } from "react-intl";
import { getShortcutHint } from "../../../key-bindings/shortcut-hint.js";
import { SettingsIcon, UserIcon } from "../../../ui/icons.js";
import { IconButton } from "../../../ui/primitives.js";
import { UpdateController } from "../application/UpdateController.js";


export function LibraryFooter(
    { collapsed, language, shortcutOverrides, actions }: {
        collapsed: boolean; language: string | undefined; shortcutOverrides?: KeyBindingOverrides;
        actions: { close: () => void; openSettings: () => void; openStyleProfile: () => void };
    }
) {
    const intl = useIntl();
    const { close, openSettings, openStyleProfile } = actions;
    return <footer className={collapsed
        ? "mt-auto flex shrink-0 flex-col items-center gap-1 border-t border-border px-0.5 py-2"
        : "flex shrink-0 items-center gap-1 border-t border-border px-2 py-2"}>
        <IconButton
            variant="quiet"
            label={intl.formatMessage({ id: "navigation.settings" })}
            title={getShortcutHint(intl.formatMessage({ id: "navigation.settings" }), KEY_BINDING_COMMAND.OPEN_SETTINGS, shortcutOverrides)}
            onClick={() => {
                close();
                openSettings();
            }}><SettingsIcon className="size-4" />
        </IconButton>
        <IconButton variant="quiet" label={intl.formatMessage({ id: "navigation.styleProfile" })} onClick={() => {
            close();
            openStyleProfile();
        }}><UserIcon className="size-4" />
        </IconButton>
        <span className="grid size-9 shrink-0 place-items-center text-micro font-medium text-muted"
            title={`${getLanguageCode(language)} · ${intl.formatMessage({ id: "navigation.local" })}`}
            aria-label={`${getLanguageCode(language)} · ${intl.formatMessage({ id: "navigation.local" })}`}>
            {getLanguageCode(language)}
        </span>
        <div className={collapsed ? "size-9 shrink-0" : "ml-auto size-9 shrink-0"}><UpdateController /></div>
    </footer>;
}


function getLanguageCode(language: string | undefined): string {
    const codes: Record<string, string> = { English: "EN", Spanish: "ES", Portuguese: "PT" };
    return language ? codes[language] ?? language.slice(0, 2).toUpperCase() : "EN";
}

