import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import type { EditorialWorkspaceClient } from "../../src/application/client.js";
import { NotificationProvider } from "../../src/notifications/NotificationProvider.js";
import { ArticleAlternatives } from "../../src/workspace/components/alternatives/ArticleAlternatives.js";
import { useArticleWorkspace } from "../../src/workspace/state/articles/article-workspace-state.js";
import { createArticleFixture, createFakeClient, renderLocalized } from "./EditorialWorkspace.test-utils.js";


// Product scenarios: editorial-workflows.article-alternatives


function Harness({ client }: { client: EditorialWorkspaceClient }) {
    const workspace = useArticleWorkspace(client, undefined, () => undefined, "en");
    return <>
        <button onClick={() => workspace.setContent("Newer writing")}>Edit source</button>
        <ArticleAlternatives workspace={workspace} />
    </>;
}


afterEach(cleanup);

it(
    "keeps generated titles separate until the Author uses one",
    async () => {
        const client = createFakeClient();
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        fireEvent.click(await screen.findByRole("button", { name: "Explore alternatives" }));
        fireEvent.click(screen.getByRole("button", { name: "Generate suggestions" }));
        await screen.findByText("First alternative");
        expect(client.updateArticle).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole("button", { name: "Close" }));
        await waitFor(() => expect(screen.queryByText("First alternative")).toBeNull());
        expect(client.updateArticle).not.toHaveBeenCalled();
        expect(vi.mocked(client.generateArticleAlternatives)).toHaveBeenCalledOnce();
    }
);

it(
    "uses a title only after explicit approval",
    async () => {
        const client = createFakeClient();
        vi.mocked(client.updateArticle).mockResolvedValue(createArticleFixture("one", "First alternative"));
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        fireEvent.click(await screen.findByRole("button", { name: "Explore alternatives" }));
        fireEvent.click(screen.getByRole("button", { name: "Generate suggestions" }));
        await screen.findByText("First alternative");
        expect(screen.getByRole("button", { name: "Use selected" }).hasAttribute("disabled")).toBe(true);
        fireEvent.click(screen.getByRole("radio", { name: "First alternative" }));
        fireEvent.click(screen.getByRole("button", { name: "Use selected" }));
        await waitFor(() => expect(client.updateArticle).toHaveBeenCalledWith("one", { title: "First alternative" }));
    }
);

it(
    "rejects suggestions generated from writing that changed while pending",
    async () => {
        const client = createFakeClient();
        let finish: (suggestions: string[]) => void = () => undefined;
        vi.mocked(client.generateArticleAlternatives).mockImplementation(
            () => new Promise(
                (resolve) => {
                    finish = resolve;
                }
            )
        );
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        fireEvent.click(await screen.findByRole("button", { name: "Explore alternatives" }));
        fireEvent.click(screen.getByRole("button", { name: "Generate suggestions" }));
        fireEvent.click(screen.getByRole("button", { name: "Edit source" }));
        expect(screen.getByRole("status").querySelector(".motion-safe\\:animate-pulse")).not.toBeNull();
        finish(["Late suggestion"]);
        await screen.findByText("Late suggestion");
        expect(screen.getByRole("button", { name: "Use selected" }).hasAttribute("disabled")).toBe(true);
        expect(client.updateArticle).not.toHaveBeenCalled();
    }
);

it(
    "omits duplicate and unchanged titles and shows secondary regeneration",
    async () => {
        const client = createFakeClient();
        vi.mocked(client.generateArticleAlternatives).mockResolvedValue(["First Article", "New title", "New title"]);
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        fireEvent.click(await screen.findByRole("button", { name: "Explore alternatives" }));
        fireEvent.click(screen.getByRole("button", { name: "Generate suggestions" }));
        await screen.findByRole("radio", { name: "New title" });
        expect(screen.getAllByRole("radio")).toHaveLength(1);
        expect(screen.getByRole("button", { name: "Generate again" })).toBeTruthy();
        expect(client.updateArticle).not.toHaveBeenCalled();
    }
);

it(
    "retains each type's suggestions and selection when switching back",
    async () => {
        const client = createFakeClient();
        vi.mocked(client.generateArticleAlternatives).mockResolvedValueOnce(["Title option"]).mockResolvedValueOnce(["Opening option"]);
        renderLocalized(<NotificationProvider><Harness client={client} /></NotificationProvider>);
        fireEvent.click(await screen.findByRole("button", { name: "Explore alternatives" }));
        fireEvent.click(screen.getByRole("button", { name: "Generate suggestions" }));
        fireEvent.click(await screen.findByRole("radio", { name: "Title option" }));
        const useButton = screen.getByRole("button", { name: "Use selected" });
        fireEvent.click(screen.getByRole("button", { name: "Opening paragraph" }));
        expect(document.body.contains(useButton)).toBe(true);
        expect(screen.getByText("Replaces the first paragraph, or is added before an opening heading, list, or code block.")).toBeTruthy();
        fireEvent.click(screen.getByRole("button", { name: "Generate suggestions" }));
        await screen.findByRole("radio", { name: "Opening option" });
        fireEvent.click(screen.getByRole("button", { name: "Titles" }));
        expect(screen.getByRole("radio", { name: "Title option" })).toHaveProperty("checked", true);
        fireEvent.click(screen.getByRole("button", { name: "Edit source" }));
        fireEvent.click(screen.getByRole("button", { name: "Opening paragraph" }));
        expect(screen.getByRole("radio", { name: "Opening option" }).hasAttribute("disabled")).toBe(true);
        expect(client.generateArticleAlternatives).toHaveBeenCalledTimes(2);
        expect(screen.queryByText("What is sent to the provider?")).toBeNull();
    }
);
