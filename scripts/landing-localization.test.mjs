import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";
import { landingLanguages, localizeLandingPage } from "../site/localize-landing-page.mjs";

test(
    "localized examples apply the accepted edit and preserve the rejected wording",
    () => {
        const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
        const whitespacePattern = /\s+/g;
        const normalize = (text) => text.replace(whitespacePattern, "");
        for (const locale of landingLanguages) {
            const document = new JSDOM(localizeLandingPage(html, locale)).window.document;
            const changes = [...document.querySelectorAll(".example-change")];
            assert.equal(changes.length, 2, locale);
            const original = [];
            const final = [];
            for (const change of changes) {
                const before = change.querySelector("p").cloneNode(true);
                const after = before.cloneNode(true);
                assert.ok(change.querySelector("del")?.textContent.trim(), locale);
                assert.ok(change.querySelector("ins")?.textContent.trim(), locale);
                assert.ok(change.querySelector("span")?.textContent.trim(), locale);
                before.querySelectorAll("ins").forEach((node) => node.remove());
                const discarded = change.classList.contains("example-change-rejected") ? "ins" : "del";
                after.querySelectorAll(discarded).forEach((node) => node.remove());
                original.push(before.textContent);
                final.push(after.textContent);
            }

            assert.equal(
                normalize(original.join(" ")),
                normalize(document.querySelector('[data-message="exampleOriginalNew"]').textContent),
                locale
            );
            assert.equal(
                normalize(final.join(" ")),
                normalize(document.querySelector('[data-message="exampleAuthorReview"]').textContent),
                locale
            );
            const guidePrefix = locale === "en" ? "/docs/" : `/docs/${locale}/`;
            assert.equal(
                document.querySelector('#providers a[href*="getting-started"]').getAttribute("href"),
                `${guidePrefix}getting-started.html#connect-optional-ai-assistance`,
                locale
            );
        }
    }
);


test(
    "landing catalogs cover source copy and produce localized static pages",
    () => {
        const html = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");
        const english = JSON.parse(readFileSync(new URL("../site/landing-locales/en.json", import.meta.url), "utf8"));
        for (const locale of landingLanguages) {
            const catalog = JSON.parse(readFileSync(new URL(`../site/landing-locales/${locale}.json`, import.meta.url), "utf8"));
            assert.deepEqual(Object.keys(catalog).sort(), Object.keys(english).sort());

            const document = new JSDOM(localizeLandingPage(html, locale)).window.document;
            const providers = [...document.querySelectorAll("#providers li")].map((provider) => provider.textContent.trim());
            assert.deepEqual(providers, ["OpenAI", "Anthropic", "Google Gemini API", "xAI Grok", "DeepSeek", "OpenCode Zen"]);
            assert.ok(document.querySelector(".brand").textContent.includes("Warplyn"));
            assert.ok(document.querySelector('.desktop-nav a[href="https://github.com/punk-link/warplyn"]').textContent.includes("GitHub"));
            assert.equal(document.querySelector('link[hreflang="en"]').href, "https://warplyn.com/");
            for (const picker of document.querySelectorAll(".guide-languages"))
                assert.equal(picker.querySelector('[aria-current="page"]').lang, locale);
        }
    }
);
