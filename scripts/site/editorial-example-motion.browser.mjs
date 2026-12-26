import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const publicAsset = /\.(html|css)$/;
const panels = [".proposal-original", ".proposal-revised", ".example-author-review"];
try {
    const page = await browser.newPage();
    await page.emulateMedia({ reducedMotion: "no-preference" });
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
            await checkPanelMotion(page, selector, width);
        }

        await checkManuscriptMotion(page);
        await page.emulateMedia({ reducedMotion: "reduce" });
        await checkStaticMotion(page);
        await page.emulateMedia({ reducedMotion: "no-preference" });
    }

    console.log("Editing panels and hero manuscript: intermediate states, reversal, reduced motion, and four widths passed.");
} finally {
    await browser.close();
}


async function checkPanelMotion(page, selector, width) {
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
        states.push((await readTransform(panel)).x);
        assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth > globalThis.innerWidth), false);
    }

    const distance = width > 800 ? 16 : 6;
    const direction = selector === ".proposal-revised" ? -1 : 1;
    assert.ok(Math.abs(states[0]) < 0.15);
    assert.ok(states[1] * direction > 0 && states[1] * direction < distance);
    assert.ok(Math.abs(states[2] - distance * direction) < 0.15);
    assert.ok(Math.abs(states[3] - states[0]) < 0.15);
}


async function readTransform(locator) {
    return locator.evaluate(
        (element) => {
            const css = globalThis.getComputedStyle(element).transform;
            const matrix = new globalThis.DOMMatrix(css);
            return { x: matrix.m41, y: matrix.m42, angle: Math.atan2(matrix.m12, matrix.m11) * 180 / Math.PI, css };
        }
    );
}


async function checkManuscriptMotion(page) {
    const manuscript = page.locator(".hero-copy > .hero-manuscript");
    const states = [];
    for (const y of [0, 160, 320, 0]) {
        await page.evaluate((top) => globalThis.scrollTo({ top, behavior: "instant" }), y);
        await page.waitForTimeout(80);
        states.push(await readTransform(manuscript));
    }

    for (const [index, expected] of [[0, { y: 4, angle: -1 }], [1, { y: 0, angle: 0 }], [2, { y: -4, angle: 1 }]]) {
        assert.ok(Math.abs(states[index].y - expected.y) < 0.15, `Manuscript lift at scroll state ${index}`);
        assert.ok(Math.abs(states[index].angle - expected.angle) < 0.15, `Manuscript angle at scroll state ${index}`);
    }

    assert.deepEqual(states[3], states[0], "Manuscript reverses when scrolling back");
}


async function checkStaticMotion(page) {
    for (const top of [0, 160, 320]) {
        await page.evaluate((top) => globalThis.scrollTo({ top, behavior: "instant" }), top);
        for (const selector of [...panels, ".hero-copy > .hero-manuscript"])
            assert.equal((await readTransform(page.locator(selector))).css, "none", `Reduced motion disables ${selector}`);
    }
}
