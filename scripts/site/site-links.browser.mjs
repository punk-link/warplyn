import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const browser = await chromium.launch();
const staticSitePathPattern = /\.(html|css)$/;
try {
    const page = await browser.newPage();
    await page.route(
        "**/*",
        async (route) => {
            const url = new URL(route.request().url());
            const path = url.pathname === "/" ? "/index.html" : url.pathname;
            if (url.hostname !== "site.test" || !staticSitePathPattern.test(path))
                return route.abort();

            await route.fulfill({ path: fileURLToPath(new URL(`../../site${path}`, import.meta.url)) });
        }
    );
    for (const path of ["/", "/plans.html"]) {
        for (const width of [1440, 768, 390, 320]) {
            await page.setViewportSize({ width, height: 900 });
            await page.goto(`http://site.test${path}`);
            const links = await page.locator("main a:not(.button):not(:has(img))").evaluateAll(
                (anchors) =>
                    anchors.filter((anchor) => !anchor.closest(".site-disclosure p, .hero-details p")).map(
                        (anchor) => {
                            const style = globalThis.getComputedStyle(anchor);
                            return {
                                text: anchor.textContent.trim(),
                                color: style.color,
                                fontSize: style.fontSize,
                                fontWeight: style.fontWeight,
                                lineHeight: style.lineHeight,
                                underline: style.textDecorationColor,
                            };
                        }
                    )
            );
            assert.ok(links.length >= 7);
            const proseLinks = page.locator("main .site-disclosure p a");
            for (const link of await proseLinks.all()) {
                const visibleUnderline = await link.evaluate(
                    (node) => {
                        const style = globalThis.getComputedStyle(node);
                        return style.textDecorationLine === "underline" && style.textDecorationColor === style.color;
                    }
                );
                assert.ok(visibleUnderline, await link.textContent());
            }

            if (path === "/") {
                const notes = page.locator(".hero-details p a");
                assert.deepEqual(await notes.allTextContents(), ["Understand the costs", "How to install"]);
                const styles = await notes.evaluateAll(
                    (nodes) => nodes.map(
                        (node) => {
                            const style = globalThis.getComputedStyle(node);
                            return {
                                font: style.font,
                                color: style.color,
                                line: style.textDecorationLine,
                                underline: style.textDecorationColor,
                                thickness: style.textDecorationThickness,
                                offset: style.textUnderlineOffset,
                            };
                        }
                    )
                );
                assert.deepEqual(styles[0], styles[1]);
                assert.equal(styles[0].line, "underline");
                assert.equal(styles[0].underline, styles[0].color);
            }

            for (const link of links) {
                assert.deepEqual(
                    { ...link, text: undefined },
                    {
                        text: undefined,
                        color: "rgb(31, 98, 101)",
                        fontSize: "16px",
                        fontWeight: "600",
                        lineHeight: "24px",
                        underline: "rgba(0, 0, 0, 0)",
                    },
                    `${path} ${width}px: ${link.text}`
                );
            }

            assert.equal(await page.evaluate(() => globalThis.document.documentElement.scrollWidth > globalThis.innerWidth), false);
            const icons = await page.locator(".capability-icon").evaluateAll(
                (elements) => elements.map(
                    (icon) => {
                        const text = icon.parentElement.querySelector("span");
                        const range = globalThis.document.createRange();
                        range.selectNodeContents(text);
                        const firstLine = range.getClientRects()[0];
                        const slot = icon.getBoundingClientRect();

                        return {
                            heading: text.textContent,
                            width: slot.width,
                            height: slot.height,
                            drawnHeight: icon.querySelector("use").getBBox().height,
                            offset: slot.y + slot.height / 2 - firstLine.y - firstLine.height / 2,
                        };
                    }
                )
            );
            for (const icon of icons) {
                assert.equal(icon.width, 24);
                assert.equal(icon.height, 24);
                assert.ok(Math.abs(icon.drawnHeight - 18) < 0.1, `${icon.heading}: consistent drawn height`);
                assert.ok(Math.abs(icon.offset) < 1.5, `${icon.heading}: aligned with the first text line at ${width}px`);
            }

            const group = page.locator('.button-row:has(a[href*="load-from-file"])');
            if (await group.count()) {
                const bounds = await group.locator("a").evaluateAll(
                    (anchors) => anchors.map(
                        (anchor) => {
                            const { x, y, width, height } = anchor.getBoundingClientRect();
                            return { x, y, width, height };
                        }
                    )
                );
                assert.ok(bounds[1].x >= bounds[0].x + bounds[0].width + 16 || bounds[1].y >= bounds[0].y + bounds[0].height + 16);
            }
        }

        await page.setViewportSize({ width: 1440, height: 900 });
        const costsLink = page.locator(".hero-ai-note a");
        if (await costsLink.count()) {
            assert.equal(await costsLink.evaluate((anchor) => globalThis.getComputedStyle(anchor).textDecorationLine), "underline");
            const textTops = await page.locator(".hero-ai-note").evaluate(
                (note) => [...note.children].map(
                    (child) => {
                        const range = globalThis.document.createRange();
                        range.selectNodeContents(child);
                        return range.getClientRects()[0].top;
                    }
                )
            );
            assert.ok(Math.abs(textTops[0] - textTops[1]) < 1, "Costs link aligns with the sentence on the same line");
            const languages = page.locator(".interface-languages");
            await languages.locator("summary").focus();
            await page.keyboard.press("Enter");
            assert.notEqual(await languages.getAttribute("open"), null);
            assert.equal(await languages.locator("li").count(), 11);
            const inset = await languages.locator("summary").evaluate(
                (summary) =>
                    Number.parseFloat(globalThis.getComputedStyle(summary).paddingInlineStart)
            );
            assert.ok(inset >= 16, "Open language summary clears its accent and focus outline");
            await page.keyboard.press("Enter");
            assert.equal(await languages.getAttribute("open"), null);
        }

        const action = page.locator("main .text-link").first();
        await action.focus();
        await page.waitForTimeout(220);
        assert.equal(await action.evaluate((anchor) => globalThis.getComputedStyle(anchor).textDecorationColor), "rgb(31, 98, 101)");
        assert.notEqual(await action.evaluate((anchor) => globalThis.getComputedStyle(anchor).outlineStyle), "none");
        await page.locator("body").click({ position: { x: 1, y: 1 } });
        await action.hover();
        await page.waitForTimeout(220);
        assert.equal(await action.evaluate((anchor) => globalThis.getComputedStyle(anchor).textDecorationColor), "rgb(31, 98, 101)");
    }

    console.log("Public-site standalone links share typography, color, spacing, hover and keyboard focus at 1440, 768, 390 and 320px.");
} finally {
    await browser.close();
}
