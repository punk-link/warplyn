import { defaultGeneralSettings, type AssistantMessage } from "@skladno/shared";
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import type { EditorialWorkspaceClient } from "../../src/application/client.js";
import { NotificationProvider } from "../../src/notifications/NotificationProvider.js";
import { AssistantAlternativesProvider } from "../../src/workspace/components/alternatives/AssistantAlternativesProvider.js";
import { AssistantTimelineMessage } from "../../src/workspace/components/assistant/timeline/AssistantTimelineMessage.js";
import { useArticleWorkspace } from "../../src/workspace/state/articles/article-workspace-state.js";
import { createArticleFixture, createFakeClient, renderLocalized } from "./EditorialWorkspace.test-utils.js";


// Product scenarios: editorial-workflows.assistant-alternatives

const reply: AssistantMessage = {
    id: "reply",
    articleId: "one",
    requestId: "request",
    role: "assistant",
    kind: "response",
    status: "completed",
    content: "- Chat title",
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z"
};


function Harness({ client }: { client: EditorialWorkspaceClient }) {
    const workspace = useArticleWorkspace(client, undefined, () => undefined, "en");
    const [active, setActive] = useState(true);
    if (!workspace.selectedArticle)
        return null;

    return <AssistantAlternativesProvider workspace={workspace} reviews={active ? [
        {
            requestId: "request",
            kind: "title",
            title: "First Article",
            content: "Draft",
            baseRevisionId: "one-revision",
            suggestions: ["Chat title"],
        }
    ] : []}>
        <button onClick={() => workspace.setContent("Newer writing")}>Edit source</button>
        <button onClick={() => setActive(false)}>Reject conversation</button>
        <AssistantTimelineMessage message={reply} generalSettings={defaultGeneralSettings} skillByRequest={new Map()} />
    </AssistantAlternativesProvider>;
}


afterEach(cleanup);

it(
    "removes interactive choices when their conversation is rejected",
    async () => {
        const client = createFakeClient();
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        await screen.findByRole("radio", { name: "Chat title" });
        fireEvent.click(screen.getByRole("button", { name: "Reject conversation" }));
        await waitFor(() => expect(screen.queryByRole("radio", { name: "Chat title" })).toBeNull());
        expect(client.updateArticle).not.toHaveBeenCalled();
    }
);

it(
    "selects and applies inside the reply with a completion timestamp",
    async () => {
        const client = createFakeClient();
        vi.mocked(client.updateArticle).mockResolvedValue(createArticleFixture("one", "Chat title"));
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        const radio = await screen.findByRole("radio", { name: "Chat title" });
        const use = screen.getByRole("button", { name: "Use selected" });
        expect(use.hasAttribute("disabled")).toBe(true);
        expect(screen.getAllByText("Chat title")).toHaveLength(1);
        expect(use.closest("article")?.querySelector("time")?.dateTime).toBe("2026-01-01T00:00:00.000Z");
        fireEvent.click(radio);
        expect(client.updateArticle).not.toHaveBeenCalled();
        fireEvent.click(use);
        await waitFor(() => expect(client.updateArticle).toHaveBeenCalledWith("one", { title: "Chat title" }));
        await screen.findByText("Requested edit applied");
        expect(use.hasAttribute("disabled")).toBe(true);
        expect(client.saveArticleRevision).not.toHaveBeenCalled();
    }
);

it(
    "blocks inline choices when the captured source changes",
    async () => {
        const client = createFakeClient();
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        const radio = await screen.findByRole("radio", { name: "Chat title" });
        fireEvent.click(screen.getByRole("button", { name: "Edit source" }));
        expect(radio.hasAttribute("disabled")).toBe(true);
        expect(screen.getByRole("button", { name: "Use selected" }).hasAttribute("disabled")).toBe(true);
        expect(client.updateArticle).not.toHaveBeenCalled();
    }
);
