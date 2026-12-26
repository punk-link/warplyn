import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { closePackaged, launchPackaged } from "../../test-support/desktop/electron-packaged-app.js";
import { createUpdateNetwork } from "./electron-update-network.js";


// Product scenario: settings.release-summary-details
test(
    "packaged updates show complete safe summaries without changing update authority",
    async () => {
        const root = await mkdtemp(join(tmpdir(), "warplyn-update-summary-"));
        const network = await createUpdateNetwork();
        const body = `## Security release\n\n- ${"Recover café writing after restarting. ".repeat(40)}\n` +
        "- <script>alert(1)</script> ![image](https://example.test/image)";
        network.setBody(body);
        let app: Awaited<ReturnType<typeof launchPackaged>> | undefined;
        const downloadable = process.platform === "win32" || process.env.WARPLYN_ELECTRON_EXECUTABLE?.endsWith(".AppImage");
        try {
            app = await launchPackaged(root, network.args);
            const page = app.page;
            await page.getByRole("button", { name: "Skip quick start", exact: true }).click();
            await expect(page.locator('dialog[aria-labelledby="update-network-permission-title"]')).toBeVisible();
            expect(network.requestCount()).toBe(0);
            await page.getByRole("button", { name: "Cancel", exact: true }).click();
            await page.getByRole("button", { name: "Settings", exact: true }).click();
            await page.getByRole("button", { name: "About Warplyn", exact: true }).click();
            expect(network.requestCount()).toBe(0);
            await page.getByRole("switch", { name: "Allow network access for updates", exact: true }).click();
            await page.getByRole("button", { name: "Allow", exact: true }).click();
            await page.getByRole("button", { name: "Check now", exact: true }).click();
            const details = page.locator('section[aria-labelledby="settings-update-changes"] p');
            await expect(details).toHaveText(body);
            expect(network.requestCount()).toBeGreaterThan(0);
            await expect(details.locator("script, img, a")).toHaveCount(0);
            await expect(page.getByRole("button", { name: "View release notes", exact: true })).toBeEnabled();
            const download = page.getByRole("button", { name: "Download", exact: true });
            await expect(download).toHaveCount(downloadable ? 1 : 0);
            await page.getByRole("heading", { name: "Changes in 99.0.0", exact: true }).scrollIntoViewIfNeeded();
            await page.screenshot({ path: "test-results/desktop/update-summary-wide.png" });
            await page.setViewportSize({ width: 760, height: 900 });
            expect(await details.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
            for (const summary of ["This release contains maintenance changes with no changes to your writing workflow.", ""]) {
                network.setBody(summary);
                await page.getByRole("button", { name: "Check now", exact: true }).click();
                await expect(details).toHaveText(summary || "Release details are unavailable. You can still update.");
                await expect(page.getByRole("button", { name: "View release notes", exact: true })).toBeEnabled();
                await expect(download).toHaveCount(downloadable ? 1 : 0);
            }

            if (process.platform === "linux" && downloadable) {
                await download.click();
                await expect(page.getByText("Couldn’t download the update. Try again.", { exact: true })).toBeVisible();
                expect(network.downloadRequestCount()).toBe(1);
                await expect(page.getByRole("button", { name: "Restart and update", exact: true })).toHaveCount(0);
                await expect(page.getByRole("button", { name: "Retry", exact: true })).toBeEnabled();
            }
        } finally {
            if (app)
                await closePackaged(app);

            await network.close();
            await rm(root, { recursive: true, force: true });
        }
    }
);
