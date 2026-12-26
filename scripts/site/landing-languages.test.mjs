import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { after } from "node:test";
import { JSDOM } from "jsdom";
import { landingLanguages, localizeLandingPage } from "../../site/localization/localize-landing-page.mjs";

const source = readFileSync(new URL("../../site/index.html", import.meta.url), "utf8");
const original = new JSDOM(source).window.document;
const landingFixtures = new Map();


after(
    () => {
        original.defaultView.close();
        for (const { document } of landingFixtures.values())
            document.defaultView.close();
    }
);


function landingFixture(language) {
    if (!landingFixtures.has(language)) {
        const catalog = JSON.parse(readFileSync(new URL(`../../site/localization/landing-locales/${language}.json`, import.meta.url), "utf8"));
        const document = new JSDOM(localizeLandingPage(source, language)).window.document;
        landingFixtures.set(language, { catalog, document });
    }

    return landingFixtures.get(language);
}


for (const language of landingLanguages) {
    test(
        `landing metadata for ${language}`,
        () => {
            const { catalog, document } = landingFixture(language);
            const path = language === "en" ? "/" : `/${language}/`;
            assert.equal(document.documentElement.lang, language);
            assert.equal(document.title, catalog.title);
            assert.equal(document.querySelector('meta[name="description"]').content, catalog.schemaDescription);
            assert.equal(document.querySelector('link[rel="canonical"]').href, `https://warplyn.com${path}`);
            assert.equal(document.querySelector('meta[property="og:url"]').content, `https://warplyn.com${path}`);
        }
    );

    test(
        `landing localized content and accessible names for ${language}`,
        () => {
            const { catalog, document } = landingFixture(language);
            assert.equal(document.querySelector(".lede").textContent.trim(), catalog.heroLedeNew);
            assert.equal(document.querySelector(".workspace-evidence img").getAttribute("alt"), catalog.socialImage);
            assert.equal(document.querySelector(".guide-languages summary").getAttribute("aria-label"), catalog.language);
            assert.equal(document.querySelector("[data-current-language]").textContent, language.toUpperCase());
            assert.ok(document.querySelector(".desktop-nav > .guide-languages"));
            assert.ok(document.querySelector(".mobile-nav .guide-languages"));
            assert.equal(document.querySelectorAll("link[hreflang]").length, 12);
            assert.equal(document.querySelectorAll(".feature-card").length, 9);
        }
    );

    test(
        `landing documentation navigation for ${language}`,
        () => {
            const { document } = landingFixture(language);
            const docs = language === "en" ? "/docs/" : `/docs/${language}/`;
            assert.equal(document.querySelector(".installer-guide").getAttribute("href"), `${docs}installation.html`);
            assert.equal(document.querySelector(".positioning-intro a").getAttribute("href"), `${docs}choosing-a-writing-workflow.html`);
            const importGuide = language === "en" ? "article-files.html#load-from-file" : "article-files.html";
            assert.equal(document.querySelector(".import-guidance a").getAttribute("href"), docs + importGuide);
        }
    );

    test(
        `landing editorial example markup for ${language}`,
        () => {
            const { catalog, document } = landingFixture(language);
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
        }
    );

    test(
        `landing platform and interface language disclosure for ${language}`,
        () => {
            const { catalog, document } = landingFixture(language);
            assert.equal(document.querySelector(".fine-print").textContent, catalog.platformNoteNew);
            assert.equal(document.querySelector(".interface-languages summary").textContent, catalog.interfaceLanguages);
            assert.ok(document.querySelector(".interface-languages.site-disclosure"));
            assert.deepEqual([...document.querySelectorAll(".interface-languages li")].map((item) => item.lang), landingLanguages);
        }
    );

    test(
        `landing localized screenshots and retired demo exclusion for ${language}`,
        () => {
            const { document } = landingFixture(language);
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
            assert.equal(document.querySelectorAll("[data-revision-scene], [data-revision-playback]").length, 0);
            assert.ok(![...document.scripts].some((script) => script.src.endsWith("/revision-demo.mjs")));
        }
    );

    test(
        `landing Plans and language navigation for ${language}`,
        () => {
            const { catalog, document } = landingFixture(language);
            const plansPath = language === "en" ? "/plans.html" : `/${language}/plans.html`;
            assert.equal(document.querySelector(`a[href="${plansPath}"]`).textContent, catalog.plans);
            for (const target of landingLanguages) {
                const href = target === "en" ? "/" : `/${target}/`;
                assert.equal(document.querySelector(`.guide-languages a[lang="${target}"]`).getAttribute("href"), href);
            }
        }
    );

    test(
        `landing guide and download navigation for ${language}`,
        () => {
            const { catalog, document } = landingFixture(language);
            const guidePrefix = language === "en" ? "/docs/" : `/docs/${language}/`;
            assert.ok(document.querySelector(`a[href="${guidePrefix}index.html"]`));
            assert.ok(document.querySelector(`a[href="${guidePrefix}data-request.html"]`));
            assert.equal(document.querySelector('a[href="https://github.com/punk-link/warplyn/releases/latest"]').textContent.trim(), catalog.download);
        }
    );

    test(
        `landing script wiring and icon preservation for ${language}`,
        () => {
            const { document } = landingFixture(language);
            assert.deepEqual([...document.scripts].map((script) => script.src), [...original.scripts].map((script) => script.src));
            assert.equal(document.querySelector(".icon-sprite").outerHTML, original.querySelector(".icon-sprite").outerHTML);
        }
    );

    test(
        `landing structured metadata for ${language}`,
        () => {
            const { catalog, document } = landingFixture(language);
            const path = language === "en" ? "/" : `/${language}/`;
            const schema = JSON.parse(document.querySelectorAll('script[type="application/ld+json"]')[1].textContent);
            assert.equal(schema.url, `https://warplyn.com${path}`);
            assert.equal(schema.description, catalog.schemaDescription);
        }
    );
}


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
        const plans = readFileSync(new URL("../../site/plans.html", import.meta.url), "utf8");
        for (const language of landingLanguages) {
            const catalog = JSON.parse(readFileSync(new URL(`../../site/localization/plans-locales/${language}.json`, import.meta.url), "utf8"));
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
        const plans = readFileSync(new URL("../../site/plans.html", import.meta.url), "utf8");
        const unknownMessage = plans.replace('data-message="plansFreeAnswer"', 'data-message="unknown"');
        const unknownMessagePattern = /Uncatalogued page message/;
        assert.throws(() => localizeLandingPage(unknownMessage, "es", "plans"), unknownMessagePattern);
    }
);


test(
    "localized examples apply the accepted edit and preserve the rejected wording",
    () => {
        const whitespacePattern = /\s+/g;
        const normalize = (text) => text.replace(whitespacePattern, "");
        for (const locale of landingLanguages) {
            const document = landingFixture(locale).document;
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
        const english = landingFixture("en").catalog;
        for (const locale of landingLanguages) {
            const { catalog, document } = landingFixture(locale);
            assert.deepEqual(Object.keys(catalog).sort(), Object.keys(english).sort());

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
