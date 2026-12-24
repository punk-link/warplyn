import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defaultGeneralSettings, type AssistantCapabilityActivity, type AssistantMessage, type AssistantSkillSummary, type FactCheckClaimPreview, type GeneralSettings } from "@skladno/shared";
import { messages } from "../../../i18n/messages.js";
import { getMessage } from "../../../i18n/test-message.js";
import { AssistantTimeline as RenderAssistantTimeline } from "./AssistantTimeline.js";


// Product scenario: workspace.assistant.checkpoint-keyboard


function AssistantTimeline(
    { state, message, errorDetails, activity, factCheckClaims, activeRequestId, setClaimSelected, collapsed, assistantMessages, streamedMessage, openView, onRetry, onCheckpoint, generalSettings, elapsedDuration, hasUnavailableAiConnection, openSettings, authorSkills }: {
        state: "idle" | "streaming" | "error";
        message: string;
        errorDetails?: string;
        activity?: AssistantCapabilityActivity;
        factCheckClaims?: FactCheckClaimPreview[];
        activeRequestId?: string;
        setClaimSelected?: (claim: string, selected: boolean) => Promise<void>;
        collapsed: boolean;
        assistantMessages?: AssistantMessage[];
        streamedMessage?: Parameters<typeof RenderAssistantTimeline>[0]["data"]["streamedMessage"];
        openView?: Parameters<typeof RenderAssistantTimeline>[0]["actions"]["openView"];
        onRetry?: Parameters<typeof RenderAssistantTimeline>[0]["actions"]["onRetry"];
        onCheckpoint?: Parameters<typeof RenderAssistantTimeline>[0]["actions"]["onCheckpoint"];
        generalSettings: GeneralSettings;
        elapsedDuration: string;
        hasUnavailableAiConnection?: boolean;
        openSettings?: () => void;
        authorSkills?: readonly AssistantSkillSummary[];
    }
) {
    return <RenderAssistantTimeline data={{ state, message, errorDetails, activity, factCheckClaims, activeRequestId, collapsed, assistantMessages, streamedMessage, generalSettings, elapsedDuration, hasUnavailableAiConnection, authorSkills }} actions={{ openView, onRetry, onCheckpoint, openSettings, setClaimSelected }} />;
}


describe(
    "AssistantTimeline",
    () => {
        afterEach(cleanup);

        it(
            "removes proposal review after dismissal while preserving completed history",
            () => {
                const data = {
                    state: "idle" as const,
                    message: "",
                    collapsed: false,
                    generalSettings: defaultGeneralSettings,
                    elapsedDuration: "",
                    assistantMessages: [{
                        id: "proposal",
                        articleId: "article",
                        role: "assistant" as const,
                        kind: "response" as const,
                        status: "completed" as const,
                        responseKind: "proposal_prepared" as const,
                        createdAt: "2026-01-01T00:00:00.000Z",
                        updatedAt: "2026-01-01T00:00:00.000Z",
                    }],
                };
                const actions = { openView: vi.fn() };
                const view = render(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={{ ...data, hasProposal: true }} actions={actions} />
                    </IntlProvider>
                );
                expect(within(view.container).getByRole("button", { name: "Review Proposal" })).toBeTruthy();
                view.rerender(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={{ ...data, hasProposal: false }} actions={actions} />
                    </IntlProvider>
                );
                expect(within(view.container).queryByRole("button", { name: "Review Proposal" })).toBeNull();
                expect(within(view.container).getByText("Proposal prepared")).toBeTruthy();
                expect(within(view.container).queryByText("Completed")).toBeNull();
            }
        );

        it(
            "keeps successful completion receipts out of the response",
            () => {
                const timestamp = "2026-01-01T00:00:00.000Z";
                const view = render(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={{
                            state: "idle",
                            message: "",
                            collapsed: false,
                            generalSettings: defaultGeneralSettings,
                            elapsedDuration: "1 second",
                            assistantMessages: [{
                                id: "response",
                                articleId: "article",
                                role: "assistant",
                                kind: "response",
                                status: "completed",
                                responseKind: "proposal_prepared",
                                createdAt: timestamp,
                                updatedAt: timestamp
                            }],
                            activity: { id: "proposalReady", status: "completed", steps: [{ id: "proposalReady", status: "completed" }] },
                        }} actions={{}} />
                    </IntlProvider>
                );
                const trail = screen.getByText("Proposal ready to review").closest("[role='status']")!;
                const response = trail.closest("article")!;
                expect(response).toBeTruthy();
                expect(response.textContent).not.toContain("Completed");
                expect(response.querySelector("time")).toBeNull();
                view.unmount();
            }
        );

        it(
            "follows new activity unless the Author has scrolled away",
            () => {
                const data = {
                    state: "streaming",
                    message: "",
                    collapsed: false,
                    generalSettings: defaultGeneralSettings,
                    elapsedDuration: "1 second"
                } as const;
                const view = render(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={data} actions={{}} />
                    </IntlProvider>
                );
                const timeline = view.container.querySelector<HTMLElement>("[aria-live='polite']")!;
                Object.defineProperties(
                    timeline,
                    {
                        scrollHeight: { configurable: true, value: 500 },
                        clientHeight: { configurable: true, value: 100 },
                    }
                );
                view.rerender(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={{ ...data, activity: { id: "article", status: "started" } }} actions={{}} />
                    </IntlProvider>
                );
                expect(timeline.scrollTop).toBe(500);
                timeline.scrollTop = 100;
                fireEvent.scroll(timeline);
                view.rerender(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={{ ...data, activity: { id: "claims", status: "started" } }} actions={{}} />
                    </IntlProvider>
                );
                expect(timeline.scrollTop).toBe(100);
                view.unmount();
            }
        );

        it(
            "shows ordered completed activity in a disclosure and falls back to Working when disabled",
            () => {
                const data = {
                    state: "streaming",
                    message: "",
                    collapsed: false,
                    generalSettings: defaultGeneralSettings,
                    elapsedDuration: "1 second",
                    activity: {
                        id: "translate",
                        status: "started",
                        steps: [{ id: "article", status: "completed" },
                            { id: "translate", status: "started" }],
                    },
                } as const;
                const view = render(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={{ ...data, activity: { ...data.activity, steps: [...data.activity.steps] } }} actions={{}} />
                    </IntlProvider>
                );
                expect(screen.getByRole("status").textContent).toContain("Preparing a translation");
                expect(screen.getByText("Reading the Article").closest("details")?.hasAttribute("open")).toBe(false);
                expect(screen.getByRole("status").closest("summary")).toBeTruthy();
                expect(screen.queryByText("Completed: Reading the Article")).toBeNull();
                view.rerender(
                    <IntlProvider locale="en" messages={messages}>
                        <RenderAssistantTimeline data={{
                            ...data,
                            activity: undefined,
                            generalSettings: { ...defaultGeneralSettings, showExecutionProgress: false }
                        }} actions={{}} />
                    </IntlProvider>
                );
                expect(screen.getByRole("status").textContent).toContain("Working");
                expect(view.container.querySelector("details")).toBeNull();
                view.unmount();
            }
        );

        it(
            "shows the resolved Skill on the Author message while the request is running",
            () => {
                const view = render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="streaming"
                        message=""
                        collapsed={false}
                        assistantMessages={[{
                            id: "author",
                            requestId: "request",
                            articleId: "article",
                            role: "author",
                            kind: "message",
                            status: "completed",
                            content: "Check for clarity",
                            createdAt: "2026-01-01T00:00:00.000Z",
                            updatedAt: "2026-01-01T00:00:00.000Z",
                        }]}
                        streamedMessage={{
                            id: "stream",
                            articleId: "article",
                            requestId: "request",
                            skillId: "flow",
                            blocks: [],
                            createdAt: "2026-01-01T00:00:00.000Z",
                            status: "pending",
                        }}
                        authorSkills={[{ reference: { source: "author", id: "flow", version: "1" }, name: "Improve flow", description: "Improve flow." }]}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );

                expect(screen.getByText("Improve flow")).toBeTruthy();
                expect(screen.getByRole("status").textContent).toContain("Working");
                view.unmount();
            }
        );

        it(
            "shows the custom Skill name in used-skill metadata",
            () => {
                render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        assistantMessages={[{ id: "response", requestId: "request", articleId: "article", role: "assistant", kind: "response", status: "completed", skillId: "em_dash_free_rephrase", content: "Done", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }]}
                        authorSkills={[{ reference: { source: "author", id: "em_dash_free_rephrase", version: "1" }, name: "Em dash-free rephrase", description: "Rephrase without em dashes." }]}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );

                const usedSkillPattern = /Used skill/;
                expect(screen.getByText(usedSkillPattern).getAttribute("title")).toBe("Em dash-free rephrase");
            }
        );

        it(
            "keeps conversation text selectable with the default cursor",
            () => {
                const view = render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );
                const timeline = view.container.querySelector<HTMLElement>("[aria-live='polite']")!;

                expect(timeline.classList.contains("select-text")).toBe(true);
                expect(timeline.classList.contains("cursor-default")).toBe(true);
            }
        );


        it(
            "leaves Up and Down to the scroll region and moves actionable results with Left and Right",
            () => {
                const assistantMessages = [
                    { id: "proposal", articleId: "article", role: "assistant" as const, kind: "response" as const, status: "completed" as const, responseKind: "proposal_prepared" as const, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
                ];
                const view = render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        assistantMessages={assistantMessages}
                        openView={vi.fn()}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );
                const timeline = view.container.querySelector<HTMLElement>("[aria-live='polite']")!;
                timeline.focus();

                expect(fireEvent.keyDown(timeline, { key: "ArrowDown" })).toBe(true);
                fireEvent.keyDown(timeline, { key: "ArrowRight" });
                expect(document.activeElement).toBe(screen.getByRole("button", { name: "Review Proposal" }));
            }
        );


        it(
            "offers persisted Author checkpoints and supports Home and End action navigation",
            async () => {
                const onCheckpoint = vi.fn();
                const assistantMessages: AssistantMessage[] = [
                    { id: "first", requestId: "request-1", articleId: "article", role: "author", kind: "message", status: "completed", content: "First", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
                    { id: "second", requestId: "request-2", articleId: "article", role: "author", kind: "message", status: "completed", content: "Second", createdAt: "2026-01-01T00:01:00.000Z", updatedAt: "2026-01-01T00:01:00.000Z" },
                ];
                const view = render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        assistantMessages={assistantMessages}
                        onCheckpoint={onCheckpoint}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );
                const timeline = view.container.querySelector<HTMLElement>("[aria-live='polite']")!;
                const laterConversationWorkPattern = /later conversation and work will be rejected/;
                const actions = screen.getAllByRole("button", { name: laterConversationWorkPattern });

                fireEvent.keyDown(timeline, { key: "End" });
                expect(document.activeElement).toBe(actions[1]);
                fireEvent.keyDown(timeline, { key: "Home" });
                expect(document.activeElement).toBe(actions[0]);
                await userEvent.click(actions[0]!);
                expect(onCheckpoint).toHaveBeenCalledWith("first");
            }
        );


        it(
            "only offers Retry for the last conversation message",
            () => {
                const assistantMessages: AssistantMessage[] = [
                    { id: "failed", requestId: "failed-request", articleId: "article", role: "assistant", kind: "response", status: "failed", content: "", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" },
                    { id: "continued", requestId: "continued-request", articleId: "article", role: "author", kind: "message", status: "completed", content: "Continue the chat", createdAt: "2026-01-01T00:01:00.000Z", updatedAt: "2026-01-01T00:01:00.000Z" },
                ];

                render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        assistantMessages={assistantMessages}
                        onRetry={vi.fn()}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );

                expect(screen.queryByRole("button", { name: "Retry" })).toBeNull();
            }
        );


        it(
            "shows persisted Fact Check claims in their Findings prepared message",
            () => {
                render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        assistantMessages={[{ id: "findings", articleId: "article", role: "assistant", kind: "response", status: "completed", responseKind: "findings_prepared", createdAt: "2026-08-13T20:30:00.000Z", updatedAt: "2026-08-13T20:30:00.000Z" }]}
                        factCheckClaims={[{ claim: "HTTP was standardized in 1999.", checked: true }]}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );

                expect(screen.getByRole("region", { name: getMessage("assistant.factCheckClaimsChecked") })).toBeTruthy();
                expect(screen.getByText("HTTP was standardized in 1999.")).toBeTruthy();
            }
        );


        it(
            "shows extracted claims during the check and lets the Author restore a skipped claim",
            async () => {
                const setClaimSelected = vi.fn(async () => undefined);
                const view = render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="streaming"
                        message=""
                        collapsed={false}
                        activeRequestId="request"
                        factCheckClaims={[{ claim: "First claim", checked: false, checking: true }, { claim: "Second claim", checked: true }]}
                        setClaimSelected={setClaimSelected}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );

                expect(screen.getByRole("region", { name: "Claims to check" })).toBeTruthy();
                const marks = view.container.querySelectorAll("li svg");
                expect([...marks].every((mark) => mark.classList.contains("size-3"))).toBe(true);
                expect(marks[0]?.querySelector("path")?.getAttribute("d")).toBe("M8 12h8");
                expect(marks[1]?.querySelector("path")?.getAttribute("d")).toBe("m8 12 2.5 2.5L16 9");
                const first = screen.getByRole("checkbox", { name: "First claim" });
                expect(first.closest("label")?.className).toContain("text-ink");
                expect(screen.getByText("Second claim").closest("li")?.querySelector("label")).toBeNull();
                await userEvent.click(first);
                expect(setClaimSelected).toHaveBeenCalledWith("First claim", false);
                expect((first as HTMLInputElement).checked).toBe(false);
                await waitFor(() => expect(first.hasAttribute("disabled")).toBe(false));
                await userEvent.click(first);
                expect(setClaimSelected).toHaveBeenCalledWith("First claim", true);
                expect((first as HTMLInputElement).checked).toBe(true);
                expect(screen.queryByRole("checkbox", { name: "Second claim" })).toBeNull();
                view.unmount();
            }
        );


        it(
            "links a partial Fact Check result to its findings",
            () => {
                const view = render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        assistantMessages={[{ id: "partial", articleId: "article", role: "assistant", kind: "response", status: "completed", responseKind: "findings_partial", createdAt: "2026-08-13T20:30:00.000Z", updatedAt: "2026-08-13T20:30:00.000Z" }]}
                        factCheckClaims={[{ claim: "The RFC was published in 1999.", checked: true }]}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );

                expect(within(view.container).getByText(getMessage("assistant.response.partialFindings"))).toBeTruthy();
                expect(within(view.container).getByRole("region", { name: getMessage("assistant.factCheckClaimsChecked") })).toBeTruthy();
            }
        );


        it(
            "keeps human-readable activity secondary while a request streams",
            () => {
                render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="streaming"
                        message=""
                        activity={{ id: "claims", status: "started" }}
                        collapsed={false}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );

                expect(screen.getByRole("status").textContent).toContain("Checking claims");
                expect(screen.queryByText("Working for 1 second")).toBeNull();
            }
        );


        it(
            "offers scrolling to the end when the timeline is away from it",
            async () => {
                const user = userEvent.setup();
                const view = render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="idle"
                        message=""
                        collapsed={false}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second" />
                    </IntlProvider>
                );
                const timeline = view.container.querySelector<HTMLElement>("[aria-live='polite']")!;
                Object.defineProperties(
                    timeline,
                    {
                        clientHeight: { configurable: true, value: 200 },
                        scrollHeight: { configurable: true, value: 500 },
                        scrollTop: { configurable: true, writable: true, value: 0 },
                    }
                );
                Object.defineProperty(
                    timeline,
                    "scrollTo",
                    {
                        value: ({ top }: ScrollToOptions) => {
                            timeline.scrollTop = top ?? 0;
                        },
                    }
                );

                fireEvent.scroll(timeline);
                const scrollToEnd = screen.getByRole("button", { name: "Scroll to end" });
                timeline.focus();
                fireEvent.keyDown(timeline, { key: "ArrowRight" });
                expect(document.activeElement).toBe(scrollToEnd);
                await user.click(scrollToEnd);

                expect(timeline.scrollTop).toBe(500);
                expect(screen.queryByRole("button", { name: "Scroll to end" })).toBeNull();
            }
        );


        it(
            "scrolls to persisted messages loaded after the timeline mounts",
            () => {
                const frames: FrameRequestCallback[] = [];
                const requestFrame = vi.spyOn(window, "requestAnimationFrame").mockImplementation(
                    (callback) => {
                        frames.push(callback);
                        return frames.length;
                    }
                );
                let scrollHeight = 100;
                const persistedMessage = { id: "persisted", articleId: "article", role: "assistant" as const, kind: "response" as const, status: "completed" as const, content: "Persisted response.", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };
                try {
                    const view = render(
                        <IntlProvider locale="en" messages={messages}><AssistantTimeline
                            state="idle"
                            message=""
                            collapsed={false}
                            generalSettings={defaultGeneralSettings}
                            elapsedDuration="1 second" />
                        </IntlProvider>
                    );
                    const timeline = view.container.querySelector<HTMLElement>("[aria-live='polite']")!;
                    Object.defineProperty(timeline, "scrollHeight", { configurable: true, get: () => scrollHeight });

                    view.rerender(
                        <IntlProvider locale="en" messages={messages}><AssistantTimeline
                            state="idle"
                            message=""
                            collapsed={false}
                            assistantMessages={[persistedMessage]}
                            generalSettings={defaultGeneralSettings}
                            elapsedDuration="1 second" />
                        </IntlProvider>
                    );

                    scrollHeight = 500;
                    expect(frames).toHaveLength(1);
                    frames[0]?.(0);
                    expect(frames).toHaveLength(2);
                    frames[1]?.(0);
                    expect(timeline.scrollTop).toBe(500);
                } finally {
                    requestFrame.mockRestore();
                }
            }
        );


        it(
            "scrolls to the rendered completion when focus is outside the Assistant",
            () => {
                const frames: FrameRequestCallback[] = [];
                const requestFrame = vi.spyOn(window, "requestAnimationFrame").mockImplementation(
                    (callback) => {
                        frames.push(callback);
                        return frames.length;
                    }
                );
                const cancelFrame = vi.spyOn(window, "cancelAnimationFrame");
                let scrollHeight = 100;
                const message = { id: "response", articleId: "article", role: "assistant" as const, kind: "response" as const, status: "completed" as const, content: "Completed response.", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" };

                try {
                    const view = render(
                        <IntlProvider locale="en" messages={messages}><AssistantTimeline
                            state="streaming"
                            message=""
                            collapsed={false}
                            assistantMessages={[]}
                            generalSettings={defaultGeneralSettings}
                            elapsedDuration="1 second" />
                        </IntlProvider>
                    );
                    const timeline = view.container.querySelector<HTMLElement>("[aria-live='polite']")!;
                    Object.defineProperty(timeline, "scrollHeight", { configurable: true, get: () => scrollHeight });
                    view.rerender(
                        <IntlProvider locale="en" messages={messages}><AssistantTimeline
                            state="idle"
                            message=""
                            collapsed={false}
                            assistantMessages={[message]}
                            generalSettings={defaultGeneralSettings}
                            elapsedDuration="1 second" />
                        </IntlProvider>
                    );

                    expect(frames).toHaveLength(1);
                    view.rerender(
                        <IntlProvider locale="en" messages={messages}><AssistantTimeline
                            state="idle"
                            message=""
                            collapsed={false}
                            assistantMessages={[message]}
                            generalSettings={defaultGeneralSettings}
                            elapsedDuration="1 second" />
                        </IntlProvider>
                    );
                    expect(cancelFrame).not.toHaveBeenCalled();
                    frames[0]?.(0);
                    expect(frames).toHaveLength(2);
                    scrollHeight = 500;
                    frames[1]?.(0);
                    expect(timeline.scrollTop).toBe(500);
                } finally {
                    requestFrame.mockRestore();
                    cancelFrame.mockRestore();
                }
            }
        );


        it(
            "offers Application Settings only for an unavailable AI connection",
            async () => {
                const user = userEvent.setup();
                const openSettings = vi.fn();
                render(
                    <IntlProvider locale="en" messages={messages}><AssistantTimeline
                        state="error"
                        message="Couldn’t complete this editorial request."
                        collapsed={false}
                        generalSettings={defaultGeneralSettings}
                        elapsedDuration="1 second"
                        hasUnavailableAiConnection
                        openSettings={openSettings} />
                    </IntlProvider>
                );

                await user.click(screen.getByRole("button", { name: "Open Application Settings" }));

                expect(openSettings).toHaveBeenCalledOnce();
            }
        );
    }
);
