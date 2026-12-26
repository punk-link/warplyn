import type { DesktopSpellingRequest, DesktopSpellingResult, DesktopSpellingSnapshot } from "@skladno/shared";
import { cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { NotificationProvider } from "../../src/notifications/NotificationProvider.js";
import { ApplicationSettings } from "../../src/settings/ApplicationSettings.js";
import { SpellingSettingsSection } from "../../src/settings/components/general/SpellingSettingsSection.js";
import { createFakeClient, renderLocalized } from "../workspace/EditorialWorkspace.test-utils.js";

afterEach(
    () => {
        cleanup();
        window.warplynSpelling = undefined;
    }
);

// Product scenarios: settings.spelling-dictionaries, settings.spelling-personal-words
it(
    "prepares dictionaries and retains failed technical words for retry",
    async () => {
        const user = userEvent.setup();
        const snapshot: DesktopSpellingSnapshot = { dictionaries: { supported: ["af", "en-US", "pt-BR"], requested: [], states: { "en-US": "ready" } }, personal: { words: ["gRPC"], failed: [], affectsSystem: true } };
        const request = vi.fn(
            async (input: DesktopSpellingRequest): Promise<DesktopSpellingResult> => {
                if (input.method === "prepare") {
                    snapshot.dictionaries.requested = input.languages;
                    snapshot.dictionaries.states = { "en-US": "ready", af: "ready", "pt-BR": "ready" };
                }

                if (input.method === "unload") {
                    snapshot.dictionaries.states[input.language] = "unloaded";
                    snapshot.dictionaries.requested = snapshot.dictionaries.requested.filter((language) => language !== input.language);
                }

                if (input.method === "addWords")
                    snapshot.personal = { words: ["gRPC", "PostgreSQL"], failed: ["failedterm"], affectsSystem: true };

                if (input.method === "removeWord")
                    snapshot.personal = { words: ["PostgreSQL"], failed: [], affectsSystem: true };

                return { ok: true as const, value: { ...snapshot } };
            }
        );
        window.warplynSpelling = { setArticleLanguage: vi.fn(), request };
        renderLocalized(<SpellingSettingsSection />);
        await screen.findByText("gRPC");
        const alsoChangesYourPattern = /also changes your operating system/;
        expect(screen.getByText(alsoChangesYourPattern)).toBeTruthy();
        const languages = screen.getByRole("group", { name: "Language dictionaries" }).textContent ?? "";
        expect(languages.indexOf("en-US")).toBeLessThan(languages.indexOf("Afrikaans"));
        const englishUnitedStatesLanguagePattern = /en-US/;
        expect(screen.queryByRole("checkbox", { name: englishUnitedStatesLanguagePattern })).toBeNull();
        const afrikaansPattern = /Afrikaans/;
        await user.click(screen.getByRole("checkbox", { name: afrikaansPattern }));
        const filter = screen.getByRole("searchbox", { name: "Filter languages" });
        await user.type(filter, "Portuguese");
        expect(screen.getAllByRole("checkbox")).toHaveLength(1);
        await user.clear(filter);
        await user.type(filter, "PT-br");
        const brazilianPortugueseLanguagePattern = /pt-BR/;
        await user.click(screen.getByRole("checkbox", { name: brazilianPortugueseLanguagePattern }));
        await user.click(screen.getByRole("button", { name: "Download dictionaries" }));
        await waitFor(() => expect(request).toHaveBeenCalledWith({ method: "prepare", languages: ["af", "pt-BR"] }));
        expect(await screen.findByText("Downloaded")).toBeTruthy();
        expect(screen.queryByRole("checkbox", { name: brazilianPortugueseLanguagePattern })).toBeNull();
        expect(screen.getByRole("button", { name: "Download dictionaries" }).hasAttribute("disabled")).toBe(true);
        const unloadPattern = /Unload.*pt-BR/;
        await user.click(screen.getByRole("button", { name: unloadPattern }));
        await screen.findByText("Unloaded");
        expect(request).toHaveBeenCalledWith({ method: "unload", language: "pt-BR" });
        expect((screen.getByRole("checkbox", { name: brazilianPortugueseLanguagePattern }) as HTMLInputElement).checked).toBe(false);
        await user.clear(filter);
        await user.type(filter, "absent");
        expect(screen.getByText("No matching languages.")).toBeTruthy();
        await user.type(screen.getByRole("textbox", { name: "Words to add" }), "PostgreSQL\nfailedterm");
        await user.click(screen.getByRole("button", { name: "Add words" }));
        await waitFor(
            () => {
                const input = screen.getByRole("textbox", { name: "Words to add" });
                expect(input instanceof HTMLTextAreaElement ? input.value : undefined).toBe("failedterm");
            }
        );
        const someWordsCouldnPattern = /Some words couldn't be added/;
        expect(screen.getByText(someWordsCouldnPattern)).toBeTruthy();
        await user.click(screen.getByRole("button", { name: "Remove gRPC from personal dictionary" }));
        await waitFor(() => expect(request).toHaveBeenCalledWith({ method: "removeWord", word: "gRPC" }));
        await user.type(screen.getByRole("textbox", { name: "Search personal dictionary" }), "absent");
        expect(screen.getByText("No matching personal words.")).toBeTruthy();
    }
);

it(
    "keeps input on native failure and exposes desktop guidance through Settings navigation",
    async () => {
        const user = userEvent.setup();
        const snapshot: DesktopSpellingSnapshot = { dictionaries: { supported: [], requested: [], states: {} }, personal: { words: [], failed: [], affectsSystem: false } };
        window.warplynSpelling = { setArticleLanguage: vi.fn(), request: vi.fn(async (request: DesktopSpellingRequest): Promise<DesktopSpellingResult> => request.method === "snapshot" ? { ok: true, value: snapshot } : { ok: false }) };
        const view = renderLocalized(<SpellingSettingsSection />);
        await screen.findByText("Spelling settings loaded.");
        await user.type(screen.getByRole("textbox", { name: "Words to add" }), "gRPC");
        await user.click(screen.getByRole("button", { name: "Add words" }));
        const couldnUpdateSpellingPattern = /Couldn't update spelling settings/;
        await screen.findByText(couldnUpdateSpellingPattern);
        const input = screen.getByRole("textbox", { name: "Words to add" });
        expect(input instanceof HTMLTextAreaElement ? input.value : undefined).toBe("gRPC");
        view.unmount();
        window.warplynSpelling = undefined;
        renderLocalized(<NotificationProvider><ApplicationSettings client={createFakeClient()} back={vi.fn()} /></NotificationProvider>);
        await user.click(screen.getByRole("button", { name: "Spelling" }));
        const useDesktopAppPattern = /Use the desktop app to download/;
        expect(await screen.findByText(useDesktopAppPattern)).toBeTruthy();
    }
);
