import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import { expect, test } from "@playwright/test";
import { launchPackaged, closePackaged } from "../../test-support/desktop/electron-packaged-app.js";


test(
    "packaged Electron Assistant failure preserves the Article and its Revision after restart",
    async () => {
        test.setTimeout(120_000);
        const root = mkdtempSync(join(tmpdir(), "skladno-electron-assistant-"));
        const resolvedRoot = realpathSync(root);
        if (!resolvedRoot.startsWith(`${realpathSync(tmpdir())}${sep}`))
            throw new Error("Unexpected Electron smoke data directory.");

        let app: Awaited<ReturnType<typeof launchPackaged>> | undefined;

        try {
            app = await launchPackaged(root, ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"]);
            let page = app.page;
            page.setDefaultTimeout(5_000);
            await page.addInitScript(() => localStorage.setItem("skladno.update-permission.v1", "complete"));
            await page.addInitScript(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
            await page.reload();
            await expect(page.evaluate(() => "skladno" in window)).resolves.toBe(true);
            await expect(
                page.evaluate(
                    () => {
                        const files = window.skladnoArticleFiles;
                        return files?.saveFile({ ticket: "unissued-ticket", format: "markdown" }, new TextEncoder().encode("Article content")).catch(
                            (error: unknown) => {
                                if (error instanceof Error)
                                    return error.message;

                                return undefined;
                            }
                        );
                    }
                )
            ).resolves.toBe("invalid_request");
            await page.setViewportSize({ width: 1024, height: 768 });

            const create = page.getByRole("button", { name: "Create" });
            if (await create.isVisible())
                await create.click();
            else
                await page.getByRole("button", { name: "New article" }).click();

            const editor = page.getByRole("textbox", { name: "Article draft" });
            await editor.pressSequentially("Electron fixture Article.");
            await page.getByRole("button", { name: "Save revision" }).click();
            await expect(page.getByRole("status", { name: "Saved", exact: true })).toBeVisible();
            await page.getByRole("button", { name: "Dismiss notification: Could not generate an Article title" }).click();

            await page.getByRole("button", { name: "Expand Editorial Assistant Panel" }).click();
            await page.getByRole("button", { name: "Quick actions" }).click();
            await page.getByRole("button", { name: "Show all skills" }).click();
            await page.getByRole("option", { name: "Translate text", exact: true }).click();
            await expect(page.locator("[data-assistant-skill-chip]")).toContainText("Translate text");
            await page.getByRole("button", { name: "Remove Translate text" }).click();
            await editor.click();
            await editor.press("ControlOrMeta+A");
            const inspect = page.getByRole("button", { name: "Inspect selected passage" });
            await expect(inspect).toBeVisible();
            await inspect.focus();
            await inspect.press("Enter");
            const selectionDialog = page.getByRole("dialog", { name: "Article selection" });
            await expect(selectionDialog.locator("p").first()).toHaveText("Electron fixture Article.");
            await page.keyboard.press("Escape");
            await expect(inspect).toBeFocused();
            await page.getByRole("combobox", { name: "Editorial guidance" }).fill("Improve flow");
            await editor.press("ControlOrMeta+End");
            await editor.pressSequentially(" Edited.");
            await expect(inspect).toHaveCount(0);
            await expect(page.getByRole("button", { name: "Send editorial request" })).toBeEnabled();
            expect(await page.evaluate(async () => (await window.skladno.getAssistantOutcomeReport()).runs.count)).toBe(0);
            await page.getByRole("button", { name: "Save revision" }).click();
            await expect(page.getByRole("status", { name: "Saved", exact: true })).toBeVisible();
            await page.getByRole("button", { name: "Dismiss notification: Could not generate an Article title" }).click();
            await expect(inspect).toHaveCount(0);
            await editor.press("ControlOrMeta+A");
            await expect(inspect).toBeVisible();
            const localMeaningVoiceNamePattern = /For local meaning and voice, selection requests/;
            await expect(page.getByText(localMeaningVoiceNamePattern)).toHaveCount(0);
            await page.getByRole("button", { name: "Quick actions" }).click();
            await expect(page.getByRole("option", { name: "Shorten text" })).toBeVisible();
            await page.getByRole("option", { name: "Shorten text" }).click();
            await page.getByRole("combobox", { name: "Editorial guidance" }).fill("Improve flow");
            await page.getByRole("button", { name: "Send editorial request" }).click();
            await expect(page.getByRole("alert")).toBeVisible();
            await expect(editor).toContainText("Electron fixture Article.");
            const outcomes = await page.evaluate(() => window.skladno.getAssistantOutcomeReport());
            expect(outcomes.runs.count).toBe(1);
            expect(outcomes.runs.outcomes.validation_failure).toBe(1);
            expect(JSON.stringify(outcomes)).not.toContain("Electron fixture Article");
            await page.evaluate(() => window.skladno.clearAssistantOutcomeReport());
            expect(await page.evaluate(async () => (await window.skladno.getAssistantOutcomeReport()).runs.count)).toBe(0);
            await page.getByRole("combobox", { name: "Editorial guidance" }).fill("Improve flow again");
            await page.getByRole("button", { name: "Send editorial request" }).click();
            await expect.poll(() => page.evaluate(async () => (await window.skladno.getAssistantOutcomeReport()).runs.count)).toBe(1);

            await page.getByRole("button", { name: "Settings", exact: true }).click();
            await page.getByRole("button", { name: "AI assistant", exact: true }).click();
            const progress = page.getByRole("switch", { name: "Show execution progress" });
            await expect(progress).toHaveAttribute("aria-checked", "true");
            await progress.click();
            await expect(progress).toHaveAttribute("aria-checked", "false");

            await closePackaged(app);
            app = undefined;
            app = await launchPackaged(root, ["--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost"]);
            page = app.page;
            expect(await page.evaluate(async () => (await window.skladno.getAssistantOutcomeReport()).runs.count)).toBe(0);
            await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("Electron fixture Article.");
            await page.getByRole("tab", { name: "Revisions" }).click();
            await expect(page.getByRole("navigation", { name: "Revision history" })).toContainText("Initial Revision");
            await page.getByRole("button", { name: "Settings", exact: true }).click();
            await page.getByRole("button", { name: "AI assistant", exact: true }).click();
            await expect(page.getByRole("switch", { name: "Show execution progress" })).toHaveAttribute("aria-checked", "false");
        } finally {
            if (app)
                await closePackaged(app);

            rmSync(resolvedRoot, { recursive: true, force: true });
        }
    }
);
