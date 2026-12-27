import { defaultGeneralSettings, type AssistantMessage } from "@skladno/shared";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { createIntl, IntlProvider } from "react-intl";
import { describe, expect, it, vi } from "vitest";
import { messages } from "../../../../../src/i18n/messages.js";
import { getSkillPresentation } from "../../../../../src/i18n/skill-presentation.js";
import { AssistantMarkdown } from "../../../../../src/workspace/components/assistant/messages/AssistantMarkdown.js";
import { AssistantTimelineMessage } from "../../../../../src/workspace/components/assistant/timeline/AssistantTimelineMessage.js";
import { skillCatalogFixture } from "../../../skill-catalog.test-fixture.js";


function renderMessage(message: AssistantMessage, props: Partial<ComponentProps<typeof AssistantTimelineMessage>> = {}) {
    const intl = createIntl({ locale: "en", messages });
    const skillNames = new Map(skillCatalogFixture.map((skill) => [skill.reference.id, getSkillPresentation(skill, intl).name]));
    return render(
        <IntlProvider locale="en" messages={messages}><AssistantTimelineMessage
            message={message}
            generalSettings={{ ...defaultGeneralSettings, dateFormat: "iso", timeFormat: "24-hour", timeZone: "UTC" }}
            skillByRequest={new Map()}
            skillNames={skillNames}
            {...props} />
        </IntlProvider>
    );
}


it(
    "shows only a Revision confirmation after a direct edit is applied",
    () => {
        const view = renderMessage(
            {
                id: "direct-edit",
                articleId: "article",
                role: "assistant",
                kind: "response",
                status: "completed",
                responseKind: "edit_applied",
                template: "edit_applied",
                content: "Repeated generated prose",
                editCandidate: { target: "article", replacement: "Generated replacement" },
                appliedEdit: { revisionId: "revision" },
                createdAt: "2026-01-01T00:00:00.000Z",
                updatedAt: "2026-01-01T00:00:00.000Z",
            }
        );
        expect(within(view.container).getByRole("status").textContent).toBe("Applied as a new Revision");
        expect(within(view.container).queryByText("Requested edit applied")).toBeNull();
        expect(within(view.container).queryByText("Generated replacement")).toBeNull();
        expect(within(view.container).queryByText("Repeated generated prose")).toBeNull();
        expect(within(view.container).queryByText("Suggested replacement")).toBeNull();
    }
);


describe(
    "AssistantTimelineMessage",
    () => {
        it(
            "hides proposal review when there is no available destination",
            () => {
                const view = renderMessage(
                    {
                        id: "proposal",
                        articleId: "article",
                        role: "assistant",
                        kind: "response",
                        status: "completed",
                        responseKind: "proposal_prepared",
                        createdAt: "2026-01-01T00:00:00.000Z",
                        updatedAt: "2026-01-01T00:00:00.000Z",
                    }
                );
                expect(within(view.container).queryByRole("button", { name: "Review Proposal" })).toBeNull();
            }
        );

        it.each(["English", "Spanish"])(
            "shows the translation target %s beside the Author's chip",
            (targetLanguage) => {
                const view = renderMessage({ id: "author", articleId: "article", role: "author", kind: "message", status: "completed", skillId: "translation", targetLanguage, createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });
                const chip = within(view.container).getByText("Translate text");
                expect(chip.parentElement?.textContent).toBe(`Translate textin ${targetLanguage}`);
            }
        );

        it(
            "shows one exact completed replacement and applies it on click",
            async () => {
                const applyEdit = vi.fn().mockResolvedValue(undefined);
                const message = {
                    id: "reply",
                    articleId: "article",
                    requestId: "request",
                    role: "assistant",
                    kind: "response",
                    status: "completed",
                    responseKind: "editorial_conversation",
                    editCandidate: { target: "selection", original: "Original text", replacement: "Exact replacement" },
                    createdAt: "2026-01-01T00:00:00.000Z",
                    updatedAt: "2026-01-01T00:00:00.000Z",
                } satisfies AssistantMessage;
                const view = renderMessage(message, { applyEdit });
                expect(within(view.container).getByText("Exact replacement")).toBeTruthy();
                await userEvent.setup().click(within(view.container).getByRole("button", { name: "Apply to selection" }));
                expect(applyEdit).toHaveBeenCalledWith("reply");

                view.rerender(
                    <IntlProvider locale="en" messages={messages}><AssistantTimelineMessage
                        message={{ ...message, appliedEdit: { revisionId: "revision" } }}
                        generalSettings={defaultGeneralSettings}
                        skillByRequest={new Map()}
                        applyEdit={applyEdit} />
                    </IntlProvider>
                );
                expect(within(view.container).queryByRole("button", { name: "Apply to selection" })).toBeNull();
                expect(within(view.container).getByText("Applied as a new Revision")).toBeTruthy();
                expect(within(view.container).queryByText("Exact replacement")).toBeNull();
                expect(within(view.container).queryByText("Original text")).toBeNull();
                expect(within(view.container).queryByText("Suggested replacement")).toBeNull();
            }
        );

        it(
            "does not offer replacement for ordinary or incomplete replies",
            () => {
                const applyEdit = vi.fn();
                const message = {
                    id: "reply",
                    articleId: "article",
                    requestId: "request",
                    role: "assistant",
                    kind: "response",
                    status: "completed",
                    content: "Option one or two",
                    createdAt: "2026-01-01T00:00:00.000Z",
                    updatedAt: "2026-01-01T00:00:00.000Z",
                } satisfies AssistantMessage;
                const view = renderMessage(message, { applyEdit });
                expect(within(view.container).queryByRole("button", { name: "Replace Article" })).toBeNull();
                view.rerender(
                    <IntlProvider locale="en" messages={messages}><AssistantTimelineMessage
                        message={{ ...message, status: "failed", editCandidate: { target: "article", replacement: "After" } }}
                        generalSettings={defaultGeneralSettings}
                        skillByRequest={new Map()}
                        applyEdit={applyEdit} />
                    </IntlProvider>
                );
                expect(within(view.container).queryByRole("button", { name: "Replace Article" })).toBeNull();
            }
        );

        it.each(["article", "selection"] as const)(
            "hands a %s replacement to Proposal Review without showing or applying it in chat",
            async (target) => {
                const openView = vi.fn();
                const applyEdit = vi.fn();
                const view = renderMessage(
                    {
                        id: "proposal",
                        articleId: "article",
                        requestId: "request",
                        role: "assistant",
                        kind: "response",
                        status: "completed",
                        responseKind: "proposal_prepared",
                        content: "Generated proposal body",
                        editCandidate: { target, original: "Original passage", replacement: "Generated replacement" },
                        createdAt: "2026-01-01T00:00:00.000Z",
                        updatedAt: "2026-01-01T00:00:00.000Z",
                    },
                    { openView, applyEdit }
                );
                const scope = within(view.container);
                expect(scope.queryByText("Generated proposal body")).toBeNull();
                expect(scope.queryByText("Original passage")).toBeNull();
                expect(scope.queryByText("Generated replacement")).toBeNull();
                const applyReplacementPattern = /Replace Article|Apply to selection/;
                expect(scope.queryByRole("button", { name: applyReplacementPattern })).toBeNull();
                await userEvent.setup().click(scope.getByRole("button", { name: "Review Proposal" }));
                expect(openView).toHaveBeenCalledWith("proposal");
                expect(applyEdit).not.toHaveBeenCalled();
            }
        );
        it(
            "replaces Markdown when a response body changes",
            async () => {
                const view = render(<IntlProvider locale="en" messages={messages}><AssistantMarkdown content="First response." /></IntlProvider>);

                expect(await screen.findByText("First response.")).toBeTruthy();
                view.rerender(<IntlProvider locale="en" messages={messages}><AssistantMarkdown content="Second response." /></IntlProvider>);

                expect(await screen.findByText("Second response.")).toBeTruthy();
                expect(screen.queryByText("First response.")).toBeNull();
            }
        );


        it(
            "renders read-only Markdown while keeping HTML and unsafe links inert",
            async () => {
                const { container } = renderMessage({ id: "response", articleId: "article", requestId: "request", role: "assistant", kind: "response", status: "completed", content: "**Bold** [safe](https://example.test) [unsafe](javascript:alert(1)) <img src=x onerror=alert(1)>", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });

                expect((await screen.findByText("Bold")).tagName).toBe("STRONG");
                expect(screen.getByRole("link", { name: "safe" }).getAttribute("href")).toBe("https://example.test");
                expect(container.querySelector("img, a[href^='javascript:']")).toBeNull();
                expect(container.querySelector("[contenteditable='false']")).toBeTruthy();
            }
        );


        it(
            "shows the handoff metadata without repeating a Workspace artifact body",
            async () => {
                const openView = vi.fn();
                const view = renderMessage({ id: "proposal", articleId: "article", requestId: "request", role: "assistant", kind: "response", status: "completed", responseKind: "proposal_prepared", skillId: "talking_points", skillSource: "explicit", content: "A long proposal owned by the Proposal View.", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }, { openView });
                const scope = within(view.container);

                expect(scope.getByText("Talking points prepared")).toBeTruthy();
                expect(scope.queryByText("Completed")).toBeNull();
                const usedSkillPattern = /Used skill/;
                expect(scope.getByText(usedSkillPattern).getAttribute("title")).toBe("Develop key points");
                expect(scope.queryByText("A long proposal owned by the Proposal View.")).toBeNull();
                const review = scope.getByRole("button", { name: "Review Proposal" });
                expect(review.classList.contains("!size-6")).toBe(false);
                expect(review.parentElement?.classList.contains("ml-auto")).toBe(false);
                expect(review.parentElement?.parentElement?.querySelector("time")?.dateTime).toBe("2026-01-01T00:00:00.000Z");
                await userEvent.setup().click(review);
                expect(openView).toHaveBeenCalledWith("proposal");
                expect(scope.getByText("2026-01-01, 00:00")).toBeTruthy();
            }
        );


        it(
            "opens the saved Skill folder for Skill Creator responses",
            async () => {
                const openSkillFolder = vi.fn();
                const view = renderMessage({ id: "skill", articleId: "article", requestId: "request", role: "assistant", kind: "response", status: "completed", skillId: "skill_creator", content: "Created a Skill.", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }, { openSkillFolder });

                await userEvent.setup().click(within(view.container).getByRole("button", { name: "Open Skill folder" }));
                expect(openSkillFolder).toHaveBeenCalledWith("request");
            }
        );


        it(
            "identifies a persisted Skill Creator response without its request source",
            () => {
                const view = renderMessage({ id: "skill", articleId: "article", requestId: "request", role: "assistant", kind: "response", status: "completed", skillId: "skill_creator", content: "Created a Skill.", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" });

                const usedSkillPattern = /Used skill/;
                expect(within(view.container).getByText(usedSkillPattern).getAttribute("title")).toBe("Skill Creator");
            }
        );


        it(
            "retries failed and cancelled attempts by their original request ID",
            async () => {
                const onRetry = vi.fn();
                const view = renderMessage({ id: "failed", articleId: "article", requestId: "original-request", role: "assistant", kind: "response", status: "failed", content: "", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }, { onRetry });

                await userEvent.setup().click(within(view.container).getByRole("button", { name: "Retry" }));
                expect(onRetry).toHaveBeenCalledWith("original-request");
            }
        );


        it(
            "places the checkpoint edit action alongside the Author message date",
            async () => {
                const onCheckpoint = vi.fn();
                const view = renderMessage({ id: "author-message", articleId: "article", requestId: "request", role: "author", kind: "message", status: "completed", content: "Author message", createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z" }, { onCheckpoint });

                const editAuthorMessagePattern = /Edit from Author message at/;
                const action = within(view.container).getByRole("button", { name: editAuthorMessagePattern });
                expect(action.previousElementSibling?.tagName).toBe("TIME");
                expect(action.previousElementSibling?.textContent).toBe("2026-01-01, 00:00");
                expect(action.parentElement?.classList.contains("flex-col")).toBe(false);
                expect(action.parentElement?.classList.contains("items-center")).toBe(true);
                const bubble = screen.getByText("Author message").closest("div.rounded-panel");
                expect(bubble?.classList.contains("p-2")).toBe(true);
                expect(screen.getByText("Author message").classList.contains("mt-1")).toBe(false);
                expect(bubble?.querySelector("time, button")).toBeNull();
                await userEvent.setup().click(action);
                expect(onCheckpoint).toHaveBeenCalledWith("author-message");
            }
        );
    }
);
