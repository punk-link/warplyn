import assert from "node:assert/strict";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { landingLanguages } from "../../site/localization/localize-landing-page.mjs";

const browser = await chromium.launch();
try {
    const page = await browser.newPage();
    await page.route(
        "**/*",
        async (route) => {
            const url = new URL(route.request().url());
            if (url.hostname !== "docs.test")
                return route.abort();

            await route.fulfill({ path: resolve(`site/dist${url.pathname}`) });
        }
    );
    for (const theme of ["light", "dark"]) {
        for (const width of [1440, 390, 320]) {
            await page.setViewportSize({ width, height: 1000 });
            for (const locale of landingLanguages) {
                for (const guide of ["getting-started", "installation", "choosing-a-writing-workflow"]) {
                    const prefix = locale === "en" ? "" : `${locale}/`;
                    const path = `/docs/${prefix}${guide}.html`;
                    await page.goto(`http://docs.test${path}`);
                    await page.evaluate(
                        (value) => {
                            globalThis.document.documentElement.classList.toggle("dark", value === "dark");
                            globalThis.document.documentElement.dataset.theme = value;
                            globalThis.document.getAnimations().forEach((animation) => animation.finish());
                        },
                        theme
                    );
                    const failures = await page.locator(".vp-doc pre code span[style], .vp-doc td").evaluateAll(checkContrast);
                    assert.deepEqual(failures, [], `${path}, ${theme}, ${width}px`);
                    if (width < 960) {
                        const inset = await page.locator(".VPLocalNav").evaluate(navigationTextInset);
                        assert.ok(inset >= 8, `${path}: navigation text has ${inset}px bottom inset`);
                    }

                    assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth > globalThis.innerWidth), false, path);
                }
            }
        }
    }

    console.log("All 11 locales pass documentation contrast and navigation insets in both themes at 1440, 390 and 320px.");
} finally {
    await browser.close();
}


function checkContrast(elements) {
    const channelsPattern = /[\d.]+/g;
    const rgb = (value) => value.match(channelsPattern).map(Number);
    const luminance = (color) => color.slice(0, 3).reduce(
        (total, channel, index) => {
            const normalized = channel / 255;
            const linear = normalized <= 0.04045 ? normalized / 12.92 : ((normalized + 0.055) / 1.055) ** 2.4;
            return total + linear * [0.2126, 0.7152, 0.0722][index];
        },
        0
    );

    return elements.flatMap(
        (element) => {
            if (!element.textContent.trim())
                return [];

            let ancestor = element;
            let background;
            while (ancestor) {
                background = rgb(globalThis.getComputedStyle(ancestor).backgroundColor);
                if (background.length === 3 || background[3] === 1)
                    break;

                ancestor = ancestor.parentElement;
            }

            const foreground = rgb(globalThis.getComputedStyle(element).color);
            const values = [luminance(foreground), luminance(background)].sort((a, b) => a - b);
            const ratio = (values[1] + 0.05) / (values[0] + 0.05);

            return ratio >= 4.5 ? [] : [{ text: element.textContent.trim(), ratio, foreground, background }];
        }
    );
}


function navigationTextInset(navigation) {
    const bottom = navigation.getBoundingClientRect().bottom;
    const buttons = [...navigation.querySelectorAll("button")];
    return Math.min(
        ...buttons.map(
            (button) => {
                const range = globalThis.document.createRange();
                range.selectNodeContents(button);
                return bottom - range.getBoundingClientRect().bottom;
            }
        )
    );
}
