import type { ReactNode } from "react";
import type { ApplicationSettingsSnapshot } from "@skladno/shared";
import type { useFocusAreaNavigation } from "../../ui/focus-area-navigation.js";
import type { SettingsSection } from "../settings-sections.js";
import type { useAiSettingsController } from "../hooks/use-ai-settings-controller.js";
import { SettingsNavigation } from "./SettingsNavigation.js";
import { SettingsContent } from "./SettingsContent.js";
import { ConnectionRemovalDialog } from "./ai/ConnectionRemovalDialog.js";
import { ManagedConnectionRenameDialog } from "./ai/ManagedConnectionRenameDialog.js";


export function ApplicationSettingsSurface(
    {
        focus,
        navigation,
        content,
        ai,
    }: {
        focus: ReturnType<typeof useFocusAreaNavigation>;
        navigation: {
            section: SettingsSection;
            setSection: (section: SettingsSection) => void;
            back: () => void;
            status: string;
        };
        content: { settings: ApplicationSettingsSnapshot | undefined; sectionContent: ReactNode };
        ai: ReturnType<typeof useAiSettingsController>;
    }
) {
    return (
        <main
            ref={focus.ref}
            onFocusCapture={focus.onFocusCapture}
            onKeyDownCapture={focus.onKeyDownCapture}
            className="flex h-screen flex-col overflow-hidden bg-surface text-ink md:flex-row"
        >
            <SettingsNavigation
                section={navigation.section}
                setSection={navigation.setSection}
                back={navigation.back}
                status={navigation.status}
            />
            <SettingsContent section={navigation.section} settings={content.settings}>
                {content.sectionContent}
            </SettingsContent>
            {ai.connections.removal.pending && (
                <ConnectionRemovalDialog
                    connection={ai.connections.removal.pending}
                    close={() => ai.connections.removal.request(undefined)}
                    remove={() => void ai.connections.removal.confirm()}
                />
            )}
            {ai.connections.rename.pending && (
                <ManagedConnectionRenameDialog
                    label={ai.connections.rename.label}
                    setLabel={ai.connections.rename.setLabel}
                    close={() => ai.connections.rename.close()}
                    save={() => void ai.connections.rename.confirm()}
                />
            )}
        </main>
    );
}
