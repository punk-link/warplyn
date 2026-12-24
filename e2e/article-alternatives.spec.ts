import { expect, test } from "@playwright/test";

test(
    "alternatives are explicit, dismissible, and accepted into recoverable history",
    async ({ page, request }) => {
        await page.addInitScript(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
        await page.goto("/");
        const createdResponse = page.waitForResponse((response) => response.url().endsWith("/api/articles") && response.request().method() === "POST");
        await page.getByRole("button", { name: "New article" }).click();
        const article = await (await createdResponse).json();
        const original = "An original opening.\n\nThe rest of the Article stays intact.";
        await page.getByRole("textbox", { name: "Article draft" }).fill(original);
        await page.getByRole("button", { name: "Explore alternatives" }).click();
        const dialog = page.getByRole("dialog", { name: "Explore alternatives" });
        const initialHeight = (await dialog.boundingBox())?.height;
        await dialog.getByRole("button", { name: "Generate suggestions" }).click();
        await expect(dialog.getByText("A grounded alternative")).toBeVisible();
        const use = dialog.getByRole("button", { name: "Use selected", exact: true });
        const useBounds = await use.boundingBox();
        await dialog.getByRole("radio", { name: "A grounded alternative", exact: true }).check();
        await dialog.getByRole("button", { name: "Opening paragraph", exact: true }).click();
        expect(await use.boundingBox()).toEqual(useBounds);
        expect(await use.evaluate((button) => getComputedStyle(button).transitionProperty)).toBe("none");
        expect((await dialog.boundingBox())?.height).toBe(initialHeight);
        await dialog.getByRole("button", { name: "Discussion prompt", exact: true }).click();
        expect((await dialog.boundingBox())?.height).toBe(initialHeight);
        await dialog.getByRole("button", { name: "Titles", exact: true }).click();
        await expect(dialog.getByRole("radio", { name: "A grounded alternative", exact: true })).toBeChecked();
        await dialog.getByRole("button", { name: "Close" }).click();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("An original opening.");
        await page.getByRole("button", { name: "Explore alternatives" }).click();
        await dialog.getByRole("button", { name: "Opening paragraph", exact: true }).click();
        await dialog.getByRole("button", { name: "Generate suggestions" }).click();
        await dialog.getByRole("radio", { name: "A grounded alternative", exact: true }).check();
        await dialog.getByRole("button", { name: "Use selected", exact: true }).click();
        await expect(dialog).not.toBeVisible();
        const read = async () => (await request.get(`http://127.0.0.1:8787/api/articles/${article.id}`)).json();
        await expect.poll(async () => (await read()).currentRevision.content).toBe("A grounded alternative\n\nThe rest of the Article stays intact.");
        const revisions = await (await request.get(`http://127.0.0.1:8787/api/articles/${article.id}/revisions`)).json();
        expect(revisions.some((revision: { content: string }) => revision.content === original)).toBe(true);
        await page.reload();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("A grounded alternative");
    }
);
