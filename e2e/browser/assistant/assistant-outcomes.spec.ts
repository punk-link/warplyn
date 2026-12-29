import { expect, test } from "@playwright/test";
import { openReadyArticle } from "../../test-support/browser/ready-article-fixture.js";

test(
    "local outcome reports reflect persisted chat alternatives and explicit clearing",
    async ({ page }) => {
        const reportUrl = "http://127.0.0.1:8787/api/assistant/outcomes";
        await page.request.delete(reportUrl);
        await page.addInitScript(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
        await openReadyArticle(page, "Outcome fixture", "PRIVATE synthetic Article.");
        await page.getByRole("combobox", { name: "Editorial guidance" }).fill("E2E alternative openings");
        await page.getByRole("button", { name: "Send editorial request", exact: true }).click();
        await expect(page.getByRole("radio", { name: "A grounded alternative", exact: true })).toBeVisible();
        const response = await page.request.get(reportUrl);
        expect(response.headers()["cache-control"]).toBe("no-store");
        const report = await response.json();
        expect(report.runs.outcomes.completed).toBe(1);
        expect(report.artifacts.alternatives).toBe(1);
        expect(JSON.stringify(report)).not.toContain("PRIVATE");
        await page.request.delete(reportUrl);
        expect((await (await page.request.get(reportUrl)).json()).runs.count).toBe(0);
        await page.reload();
        await expect(page.getByRole("textbox", { name: "Article draft" })).toContainText("PRIVATE synthetic Article.");
        expect((await (await page.request.get(reportUrl)).json()).runs.count).toBe(0);
    }
);
