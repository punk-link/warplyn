import { defaultGeneralSettings, type ArticleRevision, type GeneralSettings } from "@skladno/shared";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { messages } from "../../../../../src/i18n/messages.js";
import { getMessage } from "../../../../i18n/test-message.js";
import { RevisionHistoryView } from "../../../../../src/workspace/views/history/components/RevisionHistoryView.js";
import { getBypassedRevisionIds } from "../../../../../src/workspace/views/history/revision-history-presentation.js";


// Product scenarios: workspace.revisions.restore, history-and-publishing.revision-history-browsing

function createArticleRevision(
    id: string,
    content: string,
    kind: string,
    createdAt: string,
    restoredFromRevisionId?: string,
    description?: string,
): ArticleRevision {
    return {
        id,
        articleId: "article-one",
        content,
        createdAt,
        provenance: { kind },
        ...(description ? { description } : {}),
        ...(restoredFromRevisionId ? { restoredFromRevisionId } : {}),
    };
}


function renderHistory(revisions: ArticleRevision[], currentRevisionId = revisions.at(-1)?.id ?? "", generalSettings?: GeneralSettings) {
    const select = vi.fn();
    const result = render(
        <IntlProvider locale="en" messages={messages}><RevisionHistoryView
            loadRevision={vi.fn()}
            revisions={revisions}
            currentRevisionId={currentRevisionId}
            select={select}
            generalSettings={generalSettings} />
        </IntlProvider>
    );

    return { ...result, select };
}


describe(
    "RevisionHistoryView",
    () => {
        it(
            "localizes the fallback for an accepted Proposal without a generated description",
            () => {
                const revision = createArticleRevision("accepted", "Accepted body", "accepted-proposal", "2026-01-01T10:00:00.000Z");
                const localizedMessages: Record<string, string> = { ...messages, "revisions.acceptedProposal": "[Localized accepted Proposal]" };
                render(
                    <IntlProvider locale="en" messages={localizedMessages}>
                        <RevisionHistoryView
                            revisions={[revision]}
                            currentRevisionId={revision.id}
                            loadRevision={vi.fn()}
                            select={vi.fn()} />
                    </IntlProvider>
                );
                expect(screen.getAllByText("[Localized accepted Proposal]").length).toBeGreaterThan(0);
                expect(screen.queryByText("Accepted Proposal")).toBeNull();
            }
        );

        it(
            "loads only the previewed historical body and exports its original Revision number",
            async () => {
                const old = createArticleRevision("old", "Historical body", "initial", "2026-01-01T10:00:00.000Z");
                const current = createArticleRevision("current", "Current body", "author-draft", "2026-01-02T10:00:00.000Z");
                const { content, ...metadata } = old;
                const loadRevision = vi.fn().mockResolvedValue(old);
                const saveRevision = vi.fn();
                const select = vi.fn();
                render(
                    <IntlProvider locale="en" messages={messages}><RevisionHistoryView
                        revisions={[{ ...metadata, characterCount: content.length }, current]}
                        loadRevision={loadRevision}
                        currentRevisionId={current.id}
                        select={select}
                        files={{ pending: false, saveRevision }} />
                    </IntlProvider>
                );
                expect(loadRevision).not.toHaveBeenCalled();
                const user = userEvent.setup();
                await user.click(within(screen.getByRole("navigation", { name: "Revision history" })).getAllByRole("button")[1]!);
                await screen.findByText("Historical body");
                expect(loadRevision).toHaveBeenCalledExactlyOnceWith(old.id);
                await user.click(screen.getByRole("button", { name: "Save to file" }));
                expect(saveRevision).toHaveBeenCalledWith(old, 1);
                expect(select).not.toHaveBeenCalled();
            }
        );

        it(
            "keeps navigation available when loading fails and retries the same body",
            async () => {
                const old = createArticleRevision("old", "Recovered preview", "initial", "2026-01-01T10:00:00.000Z");
                const current = createArticleRevision("current", "Current body", "author-draft", "2026-01-02T10:00:00.000Z");
                const { content, ...metadata } = old;
                const loadRevision = vi.fn().mockRejectedValueOnce(new Error("Unavailable")).mockResolvedValue(old);
                render(
                    <IntlProvider locale="en" messages={messages}><RevisionHistoryView
                        revisions={[{ ...metadata, characterCount: content.length }, current]}
                        loadRevision={loadRevision}
                        currentRevisionId={current.id}
                        select={vi.fn()} />
                    </IntlProvider>
                );
                const user = userEvent.setup();
                await user.click(within(screen.getByRole("navigation", { name: "Revision history" })).getAllByRole("button")[1]!);
                await screen.findByText(messages["workspace.revisionHistoryFailed"]);
                expect(screen.getByRole("combobox")).toBeTruthy();
                await user.click(screen.getByRole("button", { name: messages["assistant.retry"] }));
                await screen.findByText("Recovered preview");
                expect(loadRevision).toHaveBeenCalledTimes(2);
            }
        );


        it(
            "exports the entire historical Article snapshot without restoring it",
            async () => {
                const old = createArticleRevision("old", "Historical **whole** Article", "initial", "2026-01-01T10:00:00.000Z");
                const current = createArticleRevision("current", "Current Article", "author-draft", "2026-01-02T10:00:00.000Z", undefined, "Updated the Article");
                const saveRevision = vi.fn().mockResolvedValue(undefined);
                const select = vi.fn();
                render(
                    <IntlProvider locale="en" messages={messages}><RevisionHistoryView
                        loadRevision={vi.fn()}
                        revisions={[old, current]}
                        currentRevisionId="current"
                        select={select}
                        files={{ pending: false, saveRevision }} />
                    </IntlProvider>
                );
                const user = userEvent.setup();
                await user.click(within(screen.getByRole("navigation", { name: "Revision history" })).getAllByRole("button")[1]!);
                await user.click(screen.getByRole("button", { name: "Save to file" }));
                expect(saveRevision).toHaveBeenCalledWith(old, 1);
                expect(select).not.toHaveBeenCalled();
                expect(current.content).toBe("Current Article");
            }
        );

        afterEach(cleanup);

        it.each(
            [
                ["third", []],
                ["restored", ["third"]],
                ["edited", ["third"]],
                ["returned", ["restored", "edited"]],
            ]
        )(
            "derives inactive Revisions from the current restore path at %s",
            (currentRevisionId, expected) => {
                const revisions = [
                    createArticleRevision("first", "First", "initial", "2026-01-01T10:00:00.000Z"),
                    createArticleRevision("second", "Second", "author-draft", "2026-01-02T10:00:00.000Z"),
                    createArticleRevision("third", "Third", "author-draft", "2026-01-03T10:00:00.000Z"),
                    createArticleRevision("restored", "Second", "restore", "2026-01-04T10:00:00.000Z", "second"),
                    createArticleRevision("edited", "Edited second", "author-draft", "2026-01-05T10:00:00.000Z"),
                    createArticleRevision("returned", "Third", "restore", "2026-01-06T10:00:00.000Z", "third"),
                ];
                const currentIndex = revisions.findIndex((revision) => revision.id === currentRevisionId);
                expect([...getBypassedRevisionIds(revisions.slice(0, currentIndex + 1), currentRevisionId)]).toEqual(expected);
            }
        );


        it(
            "mutes bypassed Revisions while keeping them available to preview and restore",
            async () => {
                const target = createArticleRevision("target", "Target text", "initial", "2026-01-01T10:00:00.000Z");
                const bypassed = createArticleRevision("bypassed", "Bypassed text", "author-draft", "2026-01-02T10:00:00.000Z", undefined, "Added two periods");
                const restored = createArticleRevision("restored", "Target text", "restore", "2026-01-03T10:00:00.000Z", "target");
                const { select } = renderHistory([target, bypassed, restored]);
                const timeline = screen.getByRole("navigation", { name: "Revision history" });
                const addedTwoPeriodsPattern = /Added two periods.*Inactive/;
                const inactive = within(timeline).getByRole("button", { name: addedTwoPeriodsPattern });
                expect(within(inactive).getByTitle("Added two periods").classList.contains("text-muted")).toBe(true);
                expect(within(timeline).getAllByText("Inactive")).toHaveLength(1);
                expect(screen.getByRole("option", { name: addedTwoPeriodsPattern })).toBeTruthy();

                const user = userEvent.setup();
                await user.click(inactive);
                expect(screen.getByText("Bypassed text")).toBeTruthy();
                await user.click(screen.getByRole("button", { name: getMessage("revisions.restore") }));
                expect(select).toHaveBeenCalledWith(bypassed);
            }
        );


        it(
            "selects the current Revision by default and shows history newest first",
            () => {
                const initial = createArticleRevision("initial", "Initial text", "initial", "2026-01-01T10:00:00.000Z");
                const current = createArticleRevision("current", "Current text", "author-draft", "2026-01-02T10:00:00.000Z", undefined, "Clarified the opening");
                const view = renderHistory([initial, current]);
                const buttons = view.container.querySelectorAll("nav button");

                expect(buttons[0]?.textContent).toContain("Clarified the opening");
                expect(screen.getByRole("heading", { name: "Clarified the opening" })).toBeTruthy();
                expect(buttons[1]?.textContent).toContain("Initial Revision");
                expect(screen.getByText("Current text")).toBeTruthy();
                expect(screen.getByText("This is the current Revision.")).toBeTruthy();
                expect(screen.getByText("Current Revision")).toBeTruthy();
                expect(screen.queryByRole("button", { name: getMessage("revisions.restore") })).toBeNull();
                expect((screen.getByRole("combobox", { name: getMessage("revisions.select") }) as HTMLSelectElement).value).toBe("current");
            }
        );


        it(
            "updates only the read-only preview when an earlier Revision is selected and sends it to restore on request",
            async () => {
                const user = userEvent.setup();
                const initial = createArticleRevision("initial", "Initial text", "initial", "2026-01-01T10:00:00.000Z");
                const current = createArticleRevision("current", "Current text", "accepted-proposal", "2026-01-02T10:00:00.000Z");
                const { select } = renderHistory([initial, current]);

                const initialRevisionPattern = /Initial Revision/;
                await user.click(screen.getAllByRole("button", { name: initialRevisionPattern })[0]!);

                expect(screen.getByText("Initial text")).toBeTruthy();
                expect((screen.getByRole("button", { name: getMessage("revisions.restore") }) as HTMLButtonElement).disabled).toBe(false);
                await user.click(screen.getByRole("button", { name: getMessage("revisions.restore") }));
                expect(select).toHaveBeenCalledWith(initial);
            }
        );


        it(
            "uses safe localized provenance labels and a quiet empty-content state",
            () => {
                const restored = createArticleRevision("restored", "", "unknown-kind", "2026-01-02T10:00:00.000Z", "initial");
                const unknown = createArticleRevision("unknown", "Saved text", "legacy-kind", "2026-01-01T10:00:00.000Z");
                renderHistory([unknown, restored], restored.id);

                expect(screen.getAllByText("Restored Revision").length).toBeGreaterThan(0);
                expect(screen.getByText("Restored from an earlier Revision")).toBeTruthy();
                expect(screen.getByText("This Revision has no saved Article text.")).toBeTruthy();
                expect(screen.getByText("Saved Revision")).toBeTruthy();
            }
        );


        it(
            "identifies a restored Revision by its target number and description",
            () => {
                const target = createArticleRevision("target", "Target", "author-draft", "2026-01-01T10:00:00.000Z", undefined, "Добавлен совет");
                const restored = createArticleRevision("restored", "Target", "restore", "2026-01-02T10:00:00.000Z", "target");
                renderHistory([target, restored], restored.id);

                expect(screen.getAllByText("Restored Revision #1 — Добавлен совет").length).toBeGreaterThan(0);
                expect(screen.getByTitle("Restored Revision #1 — Добавлен совет")).toBeTruthy();
            }
        );


        it(
            "uses distinct timeline icons for initial, manual, AI-assisted, and restored Revisions",
            () => {
                const initial = createArticleRevision("initial", "Initial", "initial", "2026-01-01T10:00:00.000Z");
                const manual = createArticleRevision("manual", "Manual", "author-draft", "2026-01-02T10:00:00.000Z");
                const ai = createArticleRevision("ai", "AI", "accepted-proposal", "2026-01-03T10:00:00.000Z");
                const restored = createArticleRevision("restored", "Restored", "restore", "2026-01-04T10:00:00.000Z", "initial");
                const view = renderHistory([initial, manual, ai, restored], restored.id);

                expect(view.container.querySelector('[data-revision-timeline-icon="initial"]')).toBeTruthy();
                expect(view.container.querySelector('[data-revision-timeline-icon="manual"]')).toBeTruthy();
                expect(view.container.querySelector('[data-revision-timeline-icon="ai"]')).toBeTruthy();
                expect(view.container.querySelector('[data-revision-timeline-icon="restored"]')).toBeTruthy();
            }
        );


        it(
            "labels the first saved text as initial while keeping the empty Revision available",
            () => {
                const empty = createArticleRevision("empty", "", "initial", "2026-01-01T10:00:00.000Z");
                const firstText = createArticleRevision("first-text", "First text", "author-draft", "2026-01-02T10:00:00.000Z");
                const view = renderHistory([empty, firstText]);
                const buttons = view.container.querySelectorAll("nav button");

                expect(buttons[0]?.textContent).toContain("Initial Revision");
                expect(buttons[1]?.textContent).toContain("Empty Revision");
                expect(view.container.querySelectorAll('[data-revision-timeline-icon="initial"]')).toHaveLength(1);
                expect(view.container.querySelectorAll('[data-revision-timeline-icon="manual"]')).toHaveLength(1);
                const emptyRevisionPattern = /Empty Revision/;
                expect(screen.getByRole("option", { name: emptyRevisionPattern })).toBeTruthy();
            }
        );


        it(
            "uses the saved time format and time zone preference for Revision timestamps",
            () => {
                const initial = createArticleRevision("initial", "Initial", "initial", "2026-01-01T15:45:00.000Z");
                renderHistory([initial], initial.id, { ...defaultGeneralSettings, timeFormat: "24-hour", timeZone: "America/New_York" });

                const formattedLocalTimePattern = /10:45/;
                expect(screen.getAllByText(formattedLocalTimePattern).length).toBeGreaterThan(0);
                const twelveHourClockMarkerPattern = /PM/;
                expect(screen.queryByText(twelveHourClockMarkerPattern)).toBeNull();
            }
        );
    }
);
