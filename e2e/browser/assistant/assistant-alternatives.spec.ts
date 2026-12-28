import { expect, test } from "@playwright/test";
import { openReadyArticle } from "../../test-support/browser/ready-article-fixture.js";

test(
    "chat reviews and applies alternatives inside the reply above its metadata",
    async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
        await openReadyArticle(page, "Alternatives fixture", "Initial fixture text.");
        const editor = page.getByRole("textbox", { name: "Article draft" });
        const content = "Original opening.\n\nUntouched body.";
        const checkpointed = page.waitForResponse(
            (response) => response.url().endsWith("/draft") &&
        response.request().method() === "PUT" && response.request().postDataJSON().content === content
        );
        await editor.fill(content);
        expect((await checkpointed).ok()).toBe(true);
        await expect(editor).toContainText("Original opening.");
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("E2E alternative openings");
        await page.getByRole("button", { name: "Send editorial request", exact: true }).click();
        const assistant = page.locator('[data-workspace-panel="editorial-assistant"]');
        const choices = assistant.getByRole("radio", { name: "A grounded alternative", exact: true });
        const choice = choices.first();
        await expect(choice).toBeVisible();
        await expect(page.getByRole("dialog", { name: "Explore alternatives" })).not.toBeVisible();
        await expect(editor).toContainText("Original opening.");
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("E2E alternative openings");
        await page.getByRole("button", { name: "Send editorial request", exact: true }).click();
        await expect(choices).toHaveCount(2);
        await choice.check();
        const use = assistant.getByRole("button", { name: "Use selected", exact: true }).first();
        const reply = use.locator("xpath=ancestor::article");
        await expect(reply.locator("time")).toBeVisible();
        await expect(reply.locator("time")).toHaveAttribute("datetime");
        await use.click();
        await expect(reply).toBeVisible();
        await expect(editor).toContainText("A grounded alternative");
        await expect(editor).toContainText("Untouched body.");
        await expect(assistant.getByRole("button", { name: "Use selected", exact: true }).nth(1)).toBeDisabled();
    }
);
