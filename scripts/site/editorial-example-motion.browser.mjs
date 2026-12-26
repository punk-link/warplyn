import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const publicAsset = /\.(html|css)$/;
const panels = [".proposal-original", ".proposal-revised", ".example-author-review"];
try {
    const page = await browser.newPage();
    await page.route(
        "**/*",
        async (route) => {
            const url = new URL(route.request().url());
            if (url.hostname !== "site.test" || !publicAsset.test(url.pathname))
                return route.abort();

            await route.fulfill({ path: fileURLToPath(new URL(`../../site${url.pathname}`, import.meta.url)) });
        }
    );
    for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto("http://site.test/index.html");
        for (const selector of panels) {
            const panel = page.locator(selector);
            const states = [];
            for (const progress of [0, 0.5, 1, 0]) {
                await panel.evaluate(
                    (element, progress) => {
                        const top = element.getBoundingClientRect().top + globalThis.scrollY;
                        const height = element.offsetHeight;
                        const viewportHeight = globalThis.innerHeight;
                        globalThis.scrollTo({ top: top - viewportHeight + progress * (viewportHeight + height) * 0.45, behavior: "instant" });
                    },
                    progress
                );
                await page.waitForTimeout(80);
                states.push(await panel.evaluate((element) => new globalThis.DOMMatrix(globalThis.getComputedStyle(element).transform).m41));
                assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth > globalThis.innerWidth), false);
            }

            const distance = width > 800 ? 16 : 6;
            const direction = selector === ".proposal-revised" ? -1 : 1;
            assert.ok(Math.abs(states[0]) < 0.15);
            assert.ok(states[1] * direction > 0 && states[1] * direction < distance);
            assert.ok(Math.abs(states[2] - distance * direction) < 0.15);
            assert.ok(Math.abs(states[3] - states[0]) < 0.15);
        }

        const highlight = page.locator(".workflow-warplyn");
        const colors = [];
        for (const progress of [0, 0.5, 1, 0]) {
            await highlight.evaluate(
                (element, progress) => {
                    const top = element.getBoundingClientRect().top + globalThis.scrollY;
                    const distance = (globalThis.innerHeight + element.offsetHeight) * 0.45;
                    globalThis.scrollTo({ top: top - globalThis.innerHeight + progress * distance, behavior: "instant" });
                },
                progress
            );
            await page.waitForTimeout(80);
            colors.push(
                await highlight.evaluate(
                    (element) => ({
                        background: globalThis.getComputedStyle(element).backgroundColor,
                        heading: globalThis.getComputedStyle(element.querySelector("h3")).color,
                        body: globalThis.getComputedStyle(element.querySelector("p")).color,
                    })
                )
            );
        }

        assert.notEqual(colors[0].background, colors[1].background);
        assert.notEqual(colors[1].background, colors[2].background);
        assert.notEqual(colors[0].heading, colors[2].heading);
        assert.deepEqual(colors[0], colors[3]);
        assert.ok(colors.every((color) => color.body === colors[0].body));
        await page.emulateMedia({ reducedMotion: "reduce" });
        assert.deepEqual(
            await highlight.evaluate(
                (element) => ({
                    background: globalThis.getComputedStyle(element).backgroundColor,
                    heading: globalThis.getComputedStyle(element.querySelector("h3")).color,
                    body: globalThis.getComputedStyle(element.querySelector("p")).color,
                })
            ),
            colors[2]
        );
        for (const selector of panels)
            assert.equal(await page.locator(selector).evaluate((element) => globalThis.getComputedStyle(element).transform), "none");

        await page.emulateMedia({ reducedMotion: "no-preference" });
    }

    console.log("Editing panels and comparison highlight: intermediate states, reversal, reduced motion, and four widths passed.");
} finally {
    await browser.close();
}
