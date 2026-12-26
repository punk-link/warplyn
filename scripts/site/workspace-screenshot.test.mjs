import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";

const source = readFileSync(new URL("../../site/landing/workspace-screenshot.mjs", import.meta.url), "utf8");


function createPreview(supportsDialog = true, setup) {
    const dom = new JSDOM(
        `<figure class="workspace-evidence"><a href="/image.png"><img src="/image.png" alt="Workspace" width="2506" height="1571"></a></figure>
        <figure class="guidance-evidence"><a href="/note.png"><img src="/note.png" alt="Editor note" width="768" height="248"></a></figure>
        <figure class="revision-evidence"><a href="/history.png"><img src="/history.png" alt="Revision history" width="240" height="347"></a></figure>
        <dialog class="screenshot-dialog"><div class="screenshot-viewport"><img></div></dialog>`,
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


test(
    "screenshot enhancement preserves modified links and restores focus after closing",
    () => {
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
    }
);

test(
    "unsupported dialogs leave the full-image link available",
    () => {
        const preview = createPreview(false);
        assert.equal(preview.link.getAttribute("aria-haspopup"), null);
        assert.equal(preview.link.getAttribute("href"), "/image.png");
        preview.dom.window.close();
    }
);


test(
    "every screenshot opens its own image and restores focus to its own link",
    () => {
        const preview = createPreview();
        const { window, dialog } = preview;
        const image = dialog.querySelector("img");
        const viewport = dialog.querySelector(".screenshot-viewport");
        for (const link of window.document.querySelectorAll("figure a")) {
            const thumbnail = link.querySelector("img");
            viewport.scrollTop = 100;
            viewport.scrollLeft = 200;
            link.dispatchEvent(new window.MouseEvent("click", { button: 0, cancelable: true }));
            assert.equal(image.getAttribute("src"), link.getAttribute("href"));
            assert.equal(image.alt, thumbnail.alt);
            assert.equal(dialog.getAttribute("aria-label"), thumbnail.alt);
            assert.equal(viewport.getAttribute("aria-label"), thumbnail.alt);
            assert.equal(dialog.style.getPropertyValue("--screenshot-width"), `${thumbnail.width}px`);
            assert.equal(viewport.scrollTop, 0);
            assert.equal(viewport.scrollLeft, 0);
            dialog.dispatchEvent(new window.Event("close"));
            assert.equal(window.document.activeElement, link);
        }

        preview.dom.window.close();
    }
);

test(
    "all screenshots follow scroll in both directions and respect reduced motion",
    () => {
        const scheduled = [];
        const motionChanged = [];
        const preference = {
            matches: false,
            addEventListener: (_name, callback) => {
                motionChanged.push(callback);
            },
        };
        const preview = createPreview(
            true,
            (window) => {
                window.CSS = { supports: () => false };
                window.matchMedia = () => preference;
                window.requestAnimationFrame = (callback) => {
                    scheduled.push(callback);
                    return 1;
                };
                for (const screenshot of window.document.querySelectorAll("figure"))
                    Object.defineProperty(screenshot, "offsetTop", { value: 1000 });

                window.innerHeight = 1000;
            }
        );
        assert.equal(preview.figure.style.getPropertyValue("--screenshot-progress"), "0");
        preview.window.scrollY = 1000;
        preview.window.dispatchEvent(new preview.window.Event("scroll"));
        scheduled.splice(0).forEach((callback) => callback());
        assert.equal(preview.figure.style.getPropertyValue("--screenshot-progress"), "1");
        preview.window.scrollY = 0;
        preview.window.dispatchEvent(new preview.window.Event("scroll"));
        scheduled.splice(0).forEach((callback) => callback());
        for (const screenshot of preview.window.document.querySelectorAll("figure"))
            assert.equal(screenshot.style.getPropertyValue("--screenshot-progress"), "0");

        preference.matches = true;
        motionChanged.forEach((callback) => callback());
        scheduled.splice(0).forEach((callback) => callback());
        assert.equal(preview.figure.style.getPropertyValue("--screenshot-progress"), "1");
        preview.dom.window.close();
    }
);
