import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const source = readFileSync(new URL("../site/workspace-screenshot.mjs", import.meta.url), "utf8");


function createPreview(supportsDialog = true, setup) {
    const dom = new JSDOM(
        '<figure class="workspace-evidence"><a href="/image.png">Screenshot</a></figure><dialog class="screenshot-dialog"></dialog>',
        { runScripts: "outside-only" },
    );
    const { window } = dom;
    const figure = window.document.querySelector("figure");
    const link = figure.querySelector("a");
    const dialog = window.document.querySelector("dialog");
    dialog.showModal = supportsDialog ? () => dialog.setAttribute("open", "") : undefined;
    setup?.(window, figure);
    window.eval(source);
    return { dom, window, figure, link, dialog };
}


test("screenshot enhancement preserves modified links and restores focus after closing", () => {
    const preview = createPreview();
    const { window, link, dialog } = preview;
    const modified = new window.MouseEvent("click", { button: 0, ctrlKey: true, cancelable: true });
    link.dispatchEvent(modified);
    assert.equal(modified.defaultPrevented, false);
    assert.equal(dialog.hasAttribute("open"), false);
    const click = new window.MouseEvent("click", { button: 0, cancelable: true });
    link.dispatchEvent(click);
    assert.equal(click.defaultPrevented, true);
    assert.equal(dialog.hasAttribute("open"), true);
    dialog.dispatchEvent(new window.Event("close"));
    assert.equal(window.document.activeElement, link);
    preview.dom.window.close();
});

test("unsupported dialogs leave the full-image link available", () => {
    const preview = createPreview(false);
    assert.equal(preview.link.getAttribute("aria-haspopup"), null);
    assert.equal(preview.link.getAttribute("href"), "/image.png");
    preview.dom.window.close();
});

test("scroll fallback changes progress and responds to reduced-motion changes", () => {
    let scheduled;
    let motionChanged;
    const preference = {
        matches: false,
        addEventListener: (_name, callback) => {
            motionChanged = callback;
        },
    };
    const preview = createPreview(true, (window, figure) => {
        window.CSS = { supports: () => false };
        window.matchMedia = () => preference;
        window.requestAnimationFrame = (callback) => {
            scheduled = callback;
            return 1;
        };
        Object.defineProperty(figure, "offsetTop", { value: 1000 });
        window.innerHeight = 1000;
    });
    assert.equal(preview.figure.style.getPropertyValue("--screenshot-progress"), "0");
    preview.window.scrollY = 1000;
    preview.window.dispatchEvent(new preview.window.Event("scroll"));
    scheduled();
    assert.equal(preview.figure.style.getPropertyValue("--screenshot-progress"), "1");
    preview.window.scrollY = 0;
    preference.matches = true;
    motionChanged();
    scheduled();
    assert.equal(preview.figure.style.getPropertyValue("--screenshot-progress"), "1");
    preview.dom.window.close();
});
