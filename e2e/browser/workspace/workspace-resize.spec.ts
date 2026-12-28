import { expect, test } from "@playwright/test";


test(
    "panel dividers distinguish idle, hover and pointer capture",
    async ({ page }) => {
        await page.addInitScript(() => localStorage.setItem("skladno.quick-start.v1", "complete"));
        await page.setViewportSize({ width: 1600, height: 900 });
        await page.emulateMedia({ reducedMotion: "reduce" });
        await page.goto("/");

        for (const name of ["Resize Article Library Panel", "Resize Editorial Assistant Panel"]) {
            const handle = page.getByRole("separator", { name, exact: true });
            const color = () => handle.evaluate(element => getComputedStyle(element, "::before").backgroundColor);
            await page.mouse.move(800, 10);
            const idle = await color();
            await handle.hover();
            const hover = await color();
            expect(hover).not.toBe(idle);
            await page.mouse.down();
            const bounds = await handle.boundingBox();
            if (!bounds)
                throw new Error("Resize handle has no bounds");

            await page.mouse.move(bounds.x + bounds.width / 2 + 1, bounds.y + bounds.height / 2);
            await expect(handle).toHaveAttribute("data-captured", "true");
            const captured = await color();
            expect(captured).not.toBe(hover);
            await page.mouse.move(800, 400);
            expect(await color()).toBe(captured);
            await page.mouse.up();
            await expect(handle).toHaveAttribute("data-captured", "false");
            await page.mouse.move(800, 10);
            expect(await color()).toBe(idle);
        }
    }
);


test(
    "widening restores the Library once after explicitly opening the Assistant",
    async ({ page }) => {
        await page.addInitScript(
            () => {
                localStorage.setItem("skladno.quick-start.v1", "complete");
                localStorage.setItem(
                    "skladno-workspace-layout",
                    JSON.stringify(
                        {
                            version: 4,
                            view: "write",
                            libraryWidth: 280,
                            assistantWidth: 384,
                            libraryCollapsed: false,
                            assistantCollapsed: false,
                            proposalWarningsDismissed: false,
                            selectedTranslationLanguages: {},
                        }
                    )
                );
            }
        );
        await page.setViewportSize({ width: 900, height: 800 });
        await page.goto("/");
        await page.getByRole("button", { name: "Expand Editorial Assistant Panel", exact: true }).click();

        const libraryResize = page.getByRole("separator", { name: "Resize Article Library Panel", exact: true });
        for (const width of [900, 980, 1008, 1100, 1239]) {
            await page.setViewportSize({ width, height: 800 });
            await expect(libraryResize).toHaveCount(0);
            await expect(page.getByRole("button", { name: "Expand Article Library Panel", exact: true })).toBeVisible();
        }

        for (const width of [1240, 1280, 1440]) {
            await page.setViewportSize({ width, height: 800 });
            await expect(libraryResize).toBeVisible();
            await expect(page.getByRole("button", { name: "Collapse Article Library Panel", exact: true })).toBeVisible();
        }

        const preferences = await page.evaluate(() => JSON.parse(localStorage.getItem("skladno-workspace-layout") ?? "{}"));
        expect(preferences.libraryCollapsed).toBe(false);
    }
);
