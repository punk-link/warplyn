import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { guideSidebar } from "../../site/user-docs/.vitepress/guide-sidebar.mjs";
import { guideLocales } from "../../site/user-docs/.vitepress/locales.mjs";

test(
    "localized guides preserve canonical sidebar groups, article order, and local links",
    () => {
        const locales = guideLocales(guideSidebar);
        for (const [lang, locale] of Object.entries(locales)) {
            if (lang === "root")
                continue;

            const sidebar = locale.themeConfig.sidebar;
            assert.equal(sidebar.length, guideSidebar.length, lang);
            sidebar.forEach(
                (section, index) => {
                    assert.ok(section.text, `${lang}: missing section label`);
                    assert.deepEqual(
                        section.items.map(({ link }) => link),
                        guideSidebar[index].items.map(({ link }) => `/${lang}${link}`),
                        lang,
                    );
                    assert.ok(section.items.every(({ text }) => text.length > 0), lang);
                }
            );
        }

        assert.equal(locales.pl.themeConfig.sidebar[0].text, "Pierwsze kroki");
        assert.equal(locales.pl.themeConfig.sidebar[1].items[0].text, "Instalacja Warplyn");
    }
);

test(
    "localized guide Previous and Next overrides keep the selected language",
    () => {
        const root = new URL("../../site/user-docs/", import.meta.url);
        const frontmatterLinkPattern = /^\s+link: "([^"]+)"$/gm;
        for (const [lang, locale] of Object.entries(guideLocales(guideSidebar))) {
            if (lang === "root")
                continue;

            const links = new Set(locale.themeConfig.sidebar.flatMap((group) => group.items.map((item) => item.link)));
            for (const link of links) {
                const page = link.endsWith("/") ? `${link}index` : link;
                const source = readFileSync(new URL(`.${page}.md`, root), "utf8");
                const frontmatter = source.split("---")[1];
                for (const [, target] of frontmatter.matchAll(frontmatterLinkPattern))
                    assert.ok(target.startsWith(`/${lang}/`), `${page}: ${target}`);
            }
        }
    }
);

test(
    "localized indexes keep canonical sections and article order",
    () => {
        const root = new URL("../../site/user-docs/", import.meta.url);
        const expected = indexSections(readFileSync(new URL("index.md", root), "utf8"));
        for (const lang of Object.keys(guideLocales(guideSidebar))) {
            if (lang === "root")
                continue;

            const source = readFileSync(new URL(`${lang}/index.md`, root), "utf8");
            assert.deepEqual(indexSections(source), expected, lang);
        }
    }
);


function indexSections(source) {
    const sectionPattern = /^## .+$/m;
    const linkPattern = /^- \[[^\]]+\]\(([^)#]+)(?:#[^)]+)?\)/gm;
    return source.split(sectionPattern).slice(1).map(
        (section) =>
            [...section.matchAll(linkPattern)].map((match) => match[1]),
    );
}
