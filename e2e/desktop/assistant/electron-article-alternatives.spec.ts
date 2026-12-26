import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { closePackaged, launchPackaged } from "../../test-support/desktop/electron-packaged-app.js";

test(
    "packaged alternatives report missing App Model without modifying writing",
    async () => {
        test.setTimeout(120000);
        const root = mkdtempSync(join(tmpdir(), "warplyn-alternatives-"));
        let app: Awaited<ReturnType<typeof launchPackaged>> | undefined;
        try {
            app = await launchPackaged(root);
            const page = app.page;
            await page.addInitScript(
                () => {
                    localStorage.setItem("skladno.quick-start.v1", "complete");
                    localStorage.setItem("skladno.update-permission.v1", "complete");
                }
            );
            await page.reload();
            const create = page.getByRole("button", { name: "Create", exact: true });
            if (await create.isVisible())
                await create.click();
            else
                await page.getByRole("button", { name: "New article", exact: true }).click();

            const editor = page.getByRole("textbox", { name: "Article draft" });
            await editor.fill("A synthetic original opening.");
            await page.getByRole("button", { name: "Explore alternatives" }).click();
            const dialog = page.getByRole("dialog", { name: "Explore alternatives" });
            await dialog.getByRole("button", { name: "Generate suggestions" }).click();
            await expect(dialog.getByRole("alert")).toContainText("Check your App Model settings");
            await dialog.getByRole("button", { name: "Close" }).click();
            await expect(editor).toHaveText("A synthetic original opening.");
        } finally {
            if (app)
                await closePackaged(app);

            rmSync(root, { recursive: true, force: true });
        }
    }
);
