import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { JSDOM } from "jsdom";
import { landingLanguages, localizeLandingPage } from "../site/localize-landing-page.mjs";

const source = readFileSync(new URL("../site/index.html", import.meta.url), "utf8");


test(
    "all landing languages translate content, metadata, and accessible names without changing behavior",
    () => {
        const original = new JSDOM(source).window.document;
        for (const language of landingLanguages) {
            const catalog = JSON.parse(readFileSync(new URL(`../site/landing-locales/${language}.json`, import.meta.url), "utf8"));
            const html = localizeLandingPage(source, language);
            const document = new JSDOM(html).window.document;
            const path = language === "en" ? "/" : `/${language}/`;
            assert.equal(document.documentElement.lang, language);
            assert.equal(document.title, catalog.title);
            assert.equal(document.querySelector('meta[name="description"]').content, catalog.schemaDescription);
            assert.equal(document.querySelector('link[rel="canonical"]').href, `https://warplyn.com${path}`);
            assert.equal(document.querySelector('meta[property="og:url"]').content, `https://warplyn.com${path}`);
            assert.equal(document.querySelector(".lede").textContent.trim(), catalog.heroLedeNew);
            assert.equal(document.querySelector(".workspace-evidence img").getAttribute("alt"), catalog.socialImage);
            assert.equal(document.querySelector(".guide-languages summary").getAttribute("aria-label"), catalog.language);
            assert.equal(document.querySelector("[data-current-language]").textContent, language.toUpperCase());
            assert.ok(document.querySelector(".desktop-nav > .guide-languages"));
            assert.ok(document.querySelector(".mobile-nav .guide-languages"));
            assert.equal(document.querySelectorAll("link[hreflang]").length, 12);
            assert.equal(document.querySelectorAll(".feature-card").length, 9);
            const docs = language === "en" ? "/docs/" : `/docs/${language}/`;
            assert.equal(document.querySelector(".installer-guide").getAttribute("href"), `${docs}installation.html`);
            assert.equal(document.querySelector(".positioning-intro a").getAttribute("href"), `${docs}choosing-a-writing-workflow.html`);
            const importGuide = language === "en" ? "article-files.html#load-from-file" : "article-files.html";
            assert.equal(document.querySelector(".import-guidance a").getAttribute("href"), docs + importGuide);
            assert.equal(document.querySelector('[data-message="exampleTitleNew"]').textContent, catalog.exampleTitleNew);
            assert.equal(document.querySelector('[data-message="exampleOriginalNew"]').textContent, catalog.exampleOriginalNew);
            assert.equal(document.querySelector('[data-message="exampleProposedNew"]').innerHTML, catalog.exampleProposedNew);
            const insertedTextTagPattern = /<ins>/g;
            const deletedTextTagPattern = /<del>/g;
            assert.equal(
                document.querySelectorAll(".editorial-example ins").length,
                (catalog.exampleProposedNew.match(insertedTextTagPattern) ?? []).length
            );
            assert.equal(
                document.querySelectorAll(".editorial-example del").length,
                (catalog.exampleProposedNew.match(deletedTextTagPattern) ?? []).length
            );
            assert.equal(document.querySelector('[data-message="exampleAuthorReview"]').textContent, catalog.exampleAuthorReview);
            assert.equal(document.querySelector('[data-message="exampleDecisionNew"]').textContent, catalog.exampleDecisionNew);
            assert.equal(document.querySelector(".fine-print").textContent, catalog.platformNoteNew);
            assert.equal(document.querySelector(".interface-languages summary").textContent, catalog.interfaceLanguages);
            assert.ok(document.querySelector(".interface-languages.site-disclosure"));
            assert.deepEqual([...document.querySelectorAll(".interface-languages li")].map((item) => item.lang), landingLanguages);
            const screenshotPrefix = language === "en" ? "/" : `/landing-screenshots/${language}/`;
            assert.equal(
                document.querySelector(".workspace-evidence img").getAttribute("src"),
                language === "en" ? "/docs/images/editorial-assistant-example.png" : `${screenshotPrefix}workspace.png`
            );
            assert.equal(
                document.querySelector(".revision-evidence img").getAttribute("src"),
                language === "en" ? "/revision-history-detail.png" : `${screenshotPrefix}revision-history.png`
            );
            assert.equal(
                document.querySelector(".guidance-evidence img").getAttribute("src"),
                language === "en" ? "/editor-note-detail.png" : `${screenshotPrefix}editor-notes.png`
            );
            assert.equal(document.querySelector(".workspace-evidence img").alt, catalog.socialImage);
            assert.equal(document.querySelectorAll("[data-revision-scene], [data-revision-playback]").length, 0);
            assert.ok(![...document.scripts].some((script) => script.src.endsWith("/revision-demo.mjs")));
            const plansPath = language === "en" ? "/plans.html" : `/${language}/plans.html`;
            assert.equal(document.querySelector(`a[href="${plansPath}"]`).textContent, catalog.plans);
            for (const target of landingLanguages) {
                const href = target === "en" ? "/" : `/${target}/`;
                assert.equal(document.querySelector(`.guide-languages a[lang="${target}"]`).getAttribute("href"), href);
            }

            const guidePrefix = language === "en" ? "/docs/" : `/docs/${language}/`;
            assert.ok(document.querySelector(`a[href="${guidePrefix}index.html"]`));
            assert.ok(document.querySelector(`a[href="${guidePrefix}data-request.html"]`));
            assert.equal(document.querySelector('a[href="https://github.com/punk-link/warplyn/releases/latest"]').textContent.trim(), catalog.download);
            assert.deepEqual([...document.scripts].map((script) => script.src), [...original.scripts].map((script) => script.src));
            assert.equal(document.querySelector(".icon-sprite").outerHTML, original.querySelector(".icon-sprite").outerHTML);
            const schema = JSON.parse(document.querySelectorAll('script[type="application/ld+json"]')[1].textContent);
            assert.equal(schema.url, `https://warplyn.com${path}`);
            assert.equal(schema.description, catalog.schemaDescription);
        }
    }
);


test(
    "uncatalogued copy and unsupported languages fail rather than silently shipping English",
    () => {
        const unsupportedPattern = /Unsupported/;
        assert.throws(() => localizeLandingPage(source, "xx"), unsupportedPattern);
        const uncataloguedPattern = /Uncatalogued/;
        const uncataloguedCopy = source.replace('data-message="heroLedeNew"', "")
            .replace("Write, revise, fact-check", "New copy, fact-check");
        assert.throws(() => localizeLandingPage(uncataloguedCopy, "es"), uncataloguedPattern);
    }
);


test(
    "plans have their own language selector and keep the selected language through navigation",
    () => {
        const plans = readFileSync(new URL("../site/plans.html", import.meta.url), "utf8");
        for (const language of landingLanguages) {
            const catalog = JSON.parse(readFileSync(new URL(`../site/plans-locales/${language}.json`, import.meta.url), "utf8"));
            const document = new JSDOM(localizeLandingPage(plans, language, "plans")).window.document;
            const prefix = language === "en" ? "/" : `/${language}/`;
            assert.equal(document.title, catalog.plansTitleNew);
            assert.equal(document.querySelector(".lede").textContent.trim(), catalog.plansIntroNew);
            assert.equal(document.querySelector('link[rel="canonical"]').href, `https://warplyn.com${prefix}plans.html`);
            assert.equal(document.querySelectorAll(".faq-list details").length, 7);
            assert.equal(document.querySelectorAll(".faq-list details.site-disclosure").length, 7);
            const actions = document.querySelector(".plans-actions");
            const features = document.querySelector(".free-card ul");
            assert.ok(actions.compareDocumentPosition(features) & document.defaultView.Node.DOCUMENT_POSITION_FOLLOWING);
            assert.equal(document.querySelectorAll(".provider-cost-card details").length, 2);
            assert.equal(document.querySelector(".usage-example").textContent.trim(), catalog.usageBody);
            assert.ok(catalog.usageBody.includes("GPT-6 Luna") && catalog.usageBody.includes("2026"));
            assert.equal(document.querySelector(".plans-hero .price-tag").textContent, "$0");
            assert.ok(document.querySelector(`a[href="${prefix}#providers"]`));
            assert.ok(document.querySelector(`a[href="${prefix}#privacy"]`));
            const guide = language === "en" ? "/docs/index.html" : `/docs/${language}/index.html`;
            assert.ok(document.querySelector(`[data-message="plansHelpAnswer"] a[href="${guide}"]`));
            assert.ok(document.querySelector(".site-header .guide-languages"));
            for (const target of landingLanguages) {
                const targetPrefix = target === "en" ? "/" : `/${target}/`;
                const selector = `.guide-languages a[lang="${target}"]`;
                assert.equal(document.querySelector(selector).getAttribute("href"), `${targetPrefix}plans.html`);
                assert.ok(document.querySelector(`link[hreflang="${target}"]`).href.endsWith(`${targetPrefix}plans.html`));
            }
        }
    }
);


test(
    "unknown plans messages fail before a page can ship with missing content",
    () => {
        const plans = readFileSync(new URL("../site/plans.html", import.meta.url), "utf8");
        const unknownMessage = plans.replace('data-message="plansFreeAnswer"', 'data-message="unknown"');
        const unknownMessagePattern = /Uncatalogued page message/;
        assert.throws(() => localizeLandingPage(unknownMessage, "es", "plans"), unknownMessagePattern);
    }
);
