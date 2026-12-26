import { test, expect } from "@playwright/test";
import { renderEvaluationDashboard } from "../../../scripts/evaluation/reporting/assistant-evaluation-dashboard.mjs";

test(
    "local evaluation dashboard shows evidence gaps and filters passing samples without network access",
    async ({ page }) => {
        const requests = [];
        await page.route(
            "**/*",
            (route) => {
                requests.push(route.request().url());
                return route.abort();
            }
        );
        const sample = {
            id: "transient-read",
            category: "recovery",
            mode: "fixture-capabilities",
            status: "completed",
            checks: [{ name: "one safe retry", pass: false }],
            calls: [],
            text: "Synthetic example.",
            latencyMs: 24,
            generation: { source: "Original synthetic passage.", selection: true },
            artifacts: [{ kind: "assistant-proposal", content: JSON.stringify({ proposal: "Revised synthetic passage." }) }]
        };
        const report = {
            source: "fixture-source",
            createdAt: "2026-12-01",
            rubric: "fixture-rubric",
            config: { provider: "openai", model: "gpt-6-luna" },
            allowanceDollars: 0.5,
            usage: { estimatedDollars: 0.03, reservedDollars: 0, unknownCalls: 1, inputTokens: 100, outputTokens: 10, calls: 3 },
            results: [sample, { ...sample, checks: [{ name: "one safe retry", pass: true }] },
                { ...sample, status: "skipped", checks: [] }]
        };
        const baselineMessage = "Baseline release v1.0.3, source fixture-baseline. Configuration and rubric match.";
        await page.setContent(renderEvaluationDashboard(report, { stale: true, baseline: report, baselineMessage }));
        await expect(page.getByRole("heading", { name: "Assistant evaluation", exact: true })).toBeVisible();
        await expect(page.getByText("STALE evidence.", { exact: false })).toBeVisible();
        await expect(page.getByText(baselineMessage, { exact: true })).toBeVisible();
        await expect(page.locator("details")).toHaveCount(3);
        await page.getByLabel("Show failures and skipped cases only").check();
        await expect(page.locator('details[data-status="pass"]')).toBeHidden();
        await expect(page.locator('details[data-status="skipped"]')).toBeVisible();
        await page.locator('details[data-status="fail"] summary').click();
        await expect(page.getByText("FAIL (general): one safe retry", { exact: true })).toBeVisible();
        await expect(page.getByText("Original synthetic passage.", { exact: true }).first()).toBeVisible();
        await expect(page.getByText("Revised synthetic passage.", { exact: true }).first()).toBeVisible();
        await expect(page.getByText("Unknown-usage calls: 1", { exact: false })).toBeVisible();
        await expect(page.getByText("fixture-capabilities; 24 ms.", { exact: false }).first()).toBeVisible();
        await page.screenshot({ path: ".codex/outputs/assistant-dashboard-desktop.png", fullPage: true });
        await page.setViewportSize({ width: 390, height: 844 });
        await expect(page.getByRole("heading", { name: "Assistant evaluation", exact: true })).toBeVisible();
        expect(await page.locator("html").evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
        await page.screenshot({ path: ".codex/outputs/assistant-dashboard-mobile.png", fullPage: true });
        expect(requests).toEqual([]);
    }
);
