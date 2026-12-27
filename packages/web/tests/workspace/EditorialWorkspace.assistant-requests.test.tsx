import { APPLICATION_ERROR, ApplicationClientError, defaultGeneralSettings, type ArticleRevision, type AssistantMessage } from "@skladno/shared";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, onTestFinished, vi } from "vitest";

import { App } from "../../src/App.js";
import { getMessage } from "../i18n/test-message.js";
import { createArticleFixture, createFakeClient, resetWorkspaceTestEnvironment } from "./EditorialWorkspace.test-utils.js";

describe(
    "Editorial Workspace assistant requests",
    () => {
        afterEach(resetWorkspaceTestEnvironment);

        it.each(["Skill loading", "Draft saving"])(
            "shows the Author message during %s",
            async (preparation) => {
                const client = createFakeClient();
                const source = createArticleFixture("one", "First Article");
                source.draft = { articleId: source.id, content: "Changed Draft", baseRevisionId: source.currentRevisionId, version: 1, updatedAt: source.updatedAt };
                client.listArticles = vi.fn().mockResolvedValue([source]);
                const user = userEvent.setup();
                render(<App client={client} />);
                await screen.findByRole("heading", { name: "First Article" });
                await user.click(screen.getByRole("button", { name: getMessage("assistant.expand") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.flowAndClarity.label") }));
                if (preparation === "Skill loading")
                    client.listAssistantSkills = vi.fn(() => new Promise<never>(() => undefined));
                else
                    client.saveArticleRevision = vi.fn(() => new Promise<never>(() => undefined));

                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));

                const workingPattern = /Working for/;
                expect(screen.getByText(workingPattern)).toBeTruthy();
                expect(screen.getByRole("article", { name: getMessage("assistant.skill.flowAndClarity.label") })).toBeTruthy();
                expect(client.streamAssistantRequest).not.toHaveBeenCalled();
            }
        );


        it(
            "keeps concurrent requests and cancellation isolated between Articles",
            async () => {
                const previousViewportWidth = window.innerWidth;
                onTestFinished(
                    () => {
                        Object.defineProperty(window, "innerWidth", { configurable: true, value: previousViewportWidth, writable: true });
                    }
                );
                Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440, writable: true });
                const client = createFakeClient();
                client.listArticles = vi.fn().mockResolvedValue([createArticleFixture("one", "First Article"), createArticleFixture("two", "Second Article")]);
                const signals: (AbortSignal | undefined)[] = [];
                const releases: (() => void)[] = [];
                client.streamAssistantRequest = vi.fn(
                    (_id, _input, _onEvent, signal) => {
                        signals.push(signal);
                        return new Promise<void>(
                            (resolve) => {
                                releases.push(resolve);
                                signal?.addEventListener("abort", () => resolve(), { once: true });
                            }
                        );
                    }
                );
                const user = userEvent.setup();
                localStorage.setItem("skladno-workspace-layout", JSON.stringify({ version: 3, view: "write", libraryCollapsed: false, assistantCollapsed: false, selectedArticleId: "one" }));
                render(<App client={client} />);
                await screen.findByRole("heading", { name: "First Article" });
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.flowAndClarity.label") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));
                await waitFor(() => expect(signals).toHaveLength(1));
                const secondArticlePattern = /Second Article/;
                await user.click(screen.getByRole("button", { name: secondArticlePattern }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.flowAndClarity.label") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));
                await waitFor(() => expect(signals).toHaveLength(2));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.stop") }));
                expect(signals[0]?.aborted).toBe(false);
                expect(signals[1]?.aborted).toBe(true);
                releases.forEach((release) => release());
            }
        );


        // Product scenarios: editorial-workflows.author-skill-creation
        it(
            "sends Skill Creator without promoting or selecting an Article Draft",
            async () => {
                const client = createFakeClient();
                const source = createArticleFixture("one", "First Article");
                source.draft = { articleId: source.id, content: "Private unfinished Draft", baseRevisionId: source.currentRevisionId, version: 1, updatedAt: source.updatedAt };
                client.listArticles = vi.fn().mockResolvedValue([source]);
                const user = userEvent.setup();

                render(<App client={client} />);
                await screen.findByRole("heading", { name: "First Article" });
                await user.click(screen.getByRole("button", { name: getMessage("assistant.expand") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.showAllSkills") }));
                await user.click(screen.getByRole("option", { name: "Skill Creator" }));
                await user.type(screen.getByRole("combobox", { name: getMessage("assistant.guidance") }), "Create a reusable Skill for concise editing.");
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));

                await waitFor(() => expect(client.streamAssistantRequest).toHaveBeenCalled());
                expect(client.saveArticleRevision).not.toHaveBeenCalled();
                expect(client.streamAssistantRequest).toHaveBeenCalledWith(
                    "one",
                    expect.objectContaining(
                        {
                            explicitSkillId: "skill_creator",
                            scope: { kind: "article", baseRevisionId: source.currentRevisionId },
                        }
                    ),
                    expect.any(Function),
                    expect.any(AbortSignal)
                );
            }
        );

        it(
            "removes a rejected translation after Assistant messages reload",
            async () => {
                const client = createFakeClient();
                const user = userEvent.setup();
                const completed = {
                    id: "polish-translation",
                    articleId: "one",
                    role: "assistant",
                    kind: "response",
                    status: "completed",
                    responseKind: "translation_proposal_prepared",
                    baseRevisionId: "one-revision",
                    editorialArtifactId: "polish-artifact",
                    translation: { content: "Polski tekst", metadata: { targetLanguage: "Polish", protectedSpans: [] } },
                    createdAt: "2026-01-01T00:00:00.000Z",
                    updatedAt: "2026-01-01T00:00:00.000Z",
                } satisfies AssistantMessage;
                let rejected = false;
                client.listAssistantMessages = vi.fn().mockImplementation(async () => [rejected ? { ...completed, status: "rejected" as const } : completed]);
                client.streamAssistantRequest = vi.fn().mockImplementation(
                    async () => {
                        rejected = true;
                    }
                );
                localStorage.setItem("skladno-workspace-layout", JSON.stringify({ version: 3, libraryWidth: 208, assistantWidth: 384, libraryCollapsed: false, assistantCollapsed: false, proposalWarningsDismissed: false, view: "translations", selectedArticleId: "one" }));

                render(<App client={client} />);

                expect(await screen.findByText("Polski tekst")).toBeTruthy();
                await user.click(screen.getByRole("button", { name: getMessage("assistant.expand") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.talkingPoints.label") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));

                await waitFor(() => expect(client.streamAssistantRequest).toHaveBeenCalled());
                expect(await screen.findByText("No translation proposal")).toBeTruthy();
            }
        );

        // product: workspace.translations.selected-language
        it(
            "restores the selected translation after navigation and restart",
            async () => {
                const client = createFakeClient();
                const user = userEvent.setup();
                localStorage.setItem("skladno-workspace-layout", JSON.stringify({ version: 3, libraryWidth: 208, assistantWidth: 384, libraryCollapsed: false, assistantCollapsed: false, proposalWarningsDismissed: false, view: "translations", selectedArticleId: "one" }));
                client.listAssistantMessages = vi.fn().mockResolvedValue(
                    [
                        {
                            id: "spanish-translation-message",
                            articleId: "one",
                            role: "assistant",
                            kind: "response",
                            status: "completed",
                            responseKind: "translation_proposal_prepared",
                            baseRevisionId: "one-revision",
                            translation: {
                                content: "Borrador traducido",
                                metadata: { targetLanguage: "Spanish", protectedSpans: [], title: "TÃ­tulo traducido" }
                            },
                            createdAt: "2026-01-01T00:00:00.000Z",
                            updatedAt: "2026-01-01T00:00:00.000Z",
                        },
                        {
                            id: "german-translation-message",
                            articleId: "one",
                            role: "assistant",
                            kind: "response",
                            status: "completed",
                            responseKind: "translation_proposal_prepared",
                            baseRevisionId: "one-revision",
                            translation: { content: "Deutscher Entwurf", metadata: { targetLanguage: "German", protectedSpans: [] } },
                            createdAt: "2026-01-01T00:01:00.000Z",
                            updatedAt: "2026-01-01T00:01:00.000Z",
                        }
                    ]
                );

                const firstWorkspace = render(<App client={client} />);

                expect(await screen.findByText("Deutscher Entwurf", {}, { timeout: 5_000 })).toBeTruthy();
                await user.click(screen.getByRole("tab", { name: "Spanish" }));
                expect(screen.getByText("Borrador traducido")).toBeTruthy();
                await user.click(screen.getByRole("tab", { name: "Write" }));
                const translationsPattern = /Translations/;
                await user.click(screen.getByRole("tab", { name: translationsPattern }));
                expect(screen.getByText("Borrador traducido")).toBeTruthy();
                firstWorkspace.unmount();

                render(<App client={client} />);

                expect(await screen.findByText("Borrador traducido")).toBeTruthy();
                await user.click(screen.getByRole("button", { name: "Edit" }));
                expect(client.createArticle).toHaveBeenCalledWith(
                    expect.objectContaining(
                        {
                            title: "TÃ­tulo traducido",
                            content: "Borrador traducido",
                            sourceArticleId: "one",
                            sourceRevisionId: "one-revision",
                        }
                    )
                );
            }
        );

        // product: application.desktop-shell-layout
        it(
            "keeps Assistant conversations isolated to the selected Article",
            async () => {
                const client = createFakeClient();
                const user = userEvent.setup();
                Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440, writable: true });
                localStorage.setItem(
                    "skladno-workspace-layout",
                    JSON.stringify(
                        {
                            version: 2,
                            libraryWidth: 208,
                            assistantWidth: 384,
                            libraryCollapsed: false,
                            assistantCollapsed: false,
                            view: "write",
                            selectedArticleId: "one",
                        }
                    )
                );
                client.listArticles = vi.fn().mockResolvedValue([createArticleFixture("one", "First Article"), createArticleFixture("two", "Second Article")]);
                client.listAssistantMessages = vi.fn().mockImplementation(
                    async (articleId: string) => [
                        {
                            id: `${articleId}-message`,
                            articleId,
                            role: "assistant" as const,
                            kind: "response" as const,
                            status: "completed" as const,
                            content: articleId === "one" ? "First Article conversation" : "Second Article conversation",
                            createdAt: "2026-01-01T00:00:00.000Z",
                            updatedAt: "2026-01-01T00:00:00.000Z",
                        }
                    ]
                );

                render(<App client={client} />);

                await screen.findByRole("heading", { name: "First Article" });
                expect(await screen.findByText("First Article conversation")).toBeTruthy();
                const secondArticlePattern = /Second Article/;
                await user.click(screen.getByRole("button", { name: secondArticlePattern }));

                expect(await screen.findByText("Second Article conversation")).toBeTruthy();
                expect(screen.queryByText("First Article conversation")).toBeNull();
            }
        );

        it(
            "keeps Assistant request errors on the Article where they occurred",
            async () => {
                const client = createFakeClient();
                const user = userEvent.setup();
                Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440, writable: true });
                localStorage.setItem(
                    "skladno-workspace-layout",
                    JSON.stringify(
                        {
                            version: 2,
                            libraryWidth: 208,
                            assistantWidth: 384,
                            libraryCollapsed: false,
                            assistantCollapsed: false,
                            view: "write",
                            selectedArticleId: "one",
                        }
                    )
                );
                client.listArticles = vi.fn().mockResolvedValue([createArticleFixture("one", "First Article"), createArticleFixture("two", "Second Article")]);
                client.streamAssistantRequest = vi.fn().mockRejectedValue(new Error("connection failed"));

                render(<App client={client} />);

                await screen.findByRole("heading", { name: "First Article" });
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.talkingPoints.label") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));

                expect((await screen.findByRole("alert")).textContent).toContain("complete this editorial request.");
                const errorDetails = screen.getByText("Error details").closest("details");
                expect(errorDetails?.open).toBe(false);
                await user.click(screen.getByText("Error details"));
                expect(errorDetails?.open).toBe(true);
                expect(screen.getByText("Couldn't complete that AI-assisted action. Your Article was not changed. Try again, or check your AI connection in Settings.")).toBeTruthy();
                const secondArticlePattern = /Second Article/;
                await user.click(screen.getByRole("button", { name: secondArticlePattern }));

                await screen.findByRole("heading", { name: "Second Article" });
                expect(screen.queryByRole("alert")).toBeNull();
            }
        );

        it(
            "stops progress and displays recovery guidance when an Assistant request times out",
            async () => {
                const client = createFakeClient();
                const user = userEvent.setup();
                client.streamAssistantRequest = vi.fn().mockRejectedValue(new ApplicationClientError(APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT, undefined, 400));
                render(<App client={client} />);
                await screen.findByRole("heading", { name: "First Article" });
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.talkingPoints.label") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));
                await screen.findByRole("alert");
                const workingPattern = /Working for/;
                expect(screen.queryByText(workingPattern)).toBeNull();
                await user.click(screen.getByText("Error details"));
                expect(screen.getByText(getMessage("errors.assistantRequestTimedOut"))).toBeTruthy();
            }
        );

        it(
            "opens Application Settings after an unavailable AI connection without changing the Article or Workspace View",
            async () => {
                const client = createFakeClient();
                const user = userEvent.setup();
                Object.defineProperty(window, "innerWidth", { configurable: true, value: 1440, writable: true });
                localStorage.setItem("skladno-workspace-layout", JSON.stringify({ version: 3, libraryWidth: 208, assistantWidth: 384, libraryCollapsed: false, assistantCollapsed: false, proposalWarningsDismissed: false, view: "revisions", selectedArticleId: "one" }));
                client.streamAssistantRequest = vi.fn().mockRejectedValue(new ApplicationClientError(APPLICATION_ERROR.ACTIVE_CONNECTION_REQUIRED, undefined, 400));

                render(<App client={client} />);

                await screen.findByRole("heading", { name: "First Article" });
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.talkingPoints.label") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));
                await user.click(await screen.findByRole("button", { name: "Open Application Settings" }));
                await user.click(screen.getAllByRole("button", { name: "Back" })[0]);

                expect(screen.getByRole("heading", { name: "First Article" })).toBeTruthy();
                expect(screen.getByRole("tab", { name: "Revisions" }).getAttribute("aria-selected")).toBe("true");
                expect(client.saveArticleRevision).not.toHaveBeenCalled();
            }
        );

        it(
            "uses the promoted Revision for every configured translation",
            async () => {
                const client = createFakeClient();
                const user = userEvent.setup();
                const promoted: ArticleRevision = { ...createArticleFixture("one", "First Article").currentRevision, id: "promoted-revision", content: "Changed Draft" };
                const source = createArticleFixture("one", "First Article");
                source.draft = { articleId: source.id, content: promoted.content, baseRevisionId: source.currentRevisionId, version: 1, updatedAt: promoted.createdAt };
                client.listArticles = vi.fn().mockResolvedValue([source]);
                client.getApplicationSettings = vi.fn().mockResolvedValue({ general: { ...defaultGeneralSettings, defaultTranslationLanguages: ["es", "de"] }, connections: [], modelPreferences: { defaultModel: "", skillOverrides: {} }, backupPolicy: { schedule: "off", retention: { mode: "count", count: 7 } }, keyBindingOverrides: {} });
                client.saveArticleDraft = vi.fn().mockResolvedValue(source.draft);
                client.saveArticleRevision = vi.fn().mockResolvedValue(promoted);
                const releases: (() => void)[] = [];
                client.streamAssistantRequest = vi.fn(() => new Promise<void>((resolve) => releases.push(resolve)));

                render(<App client={client} />);
                await screen.findByRole("textbox", { name: "Article draft" });
                await user.click(screen.getByRole("button", { name: getMessage("assistant.quickActions") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.showAllSkills") }));
                await user.click(screen.getByRole("option", { name: getMessage("assistant.skill.translation.label") }));
                await user.click(screen.getByRole("button", { name: getMessage("assistant.send") }));

                await waitFor(() => expect(client.streamAssistantRequest).toHaveBeenCalledTimes(2));
                expect(vi.mocked(client.streamAssistantRequest).mock.calls.map(([, request]) => request.kind === "new" ? request.scope.baseRevisionId : undefined)).toEqual([promoted.id, promoted.id]);
                expect(screen.getByText("in Spanish")).toBeTruthy();
                expect(screen.getByText("in German")).toBeTruthy();
                expect(client.saveArticleRevision).toHaveBeenCalledTimes(1);
                const signals = vi.mocked(client.streamAssistantRequest).mock.calls.map((call) => call[3]);
                expect(signals[0]).toBe(signals[1]);
                const translationsPattern = /Translations/;
                await user.click(screen.getByRole("tab", { name: translationsPattern }));
                expect(screen.getByText("Translating into Spanish, German…")).toBeTruthy();
                releases[0]?.();
                await waitFor(() => expect(client.listAssistantMessages).toHaveBeenCalled());
                expect(screen.getByText("Translating into Spanish, German…")).toBeTruthy();
                releases[1]?.();
                await waitFor(() => expect(screen.queryByText("Translating into Spanish, German…")).toBeNull());
            }
        );
    }
);
