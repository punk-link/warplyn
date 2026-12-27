import { readFileSync } from "node:fs";

const localeUi = JSON.parse(readFileSync(new URL("./locale-ui.json", import.meta.url), "utf8"));
const sidebarLabels = JSON.parse(readFileSync(new URL("./sidebar-labels.json", import.meta.url), "utf8"));
const languages = {
    de: "Deutsch",
    es: "Español",
    fr: "Français",
    it: "Italiano",
    ja: "日本語",
    ko: "한국어",
    pl: "Polski",
    "pt-BR": "Português (Brasil)",
    ru: "Русский",
    "zh-CN": "简体中文",
};


export function guideLocales(canonicalSidebar) {
    return Object.fromEntries(
        [
            ["root", { label: "English", lang: "en" }],
            ...Object.entries(languages).map(
                ([lang, label]) => {
                    const source = readFileSync(new URL(`../${lang}/index.md`, import.meta.url), "utf8");
                    const titlePattern = /^# (.+)$/m;
                    const title = source.match(titlePattern)[1];
                    const sidebar = localizeSidebar(canonicalSidebar, lang);

                    return [
                        lang,
                        {
                            label,
                            lang,
                            title,
                            themeConfig: {
                                ...localeUi[lang],
                                nav: [
                                    { text: title, link: `/${lang}/` },
                                    { text: "Warplyn", link: `https://warplyn.com/${lang}/`, target: "_self" },
                                ],
                                sidebar,
                            },
                        }
                    ];
                }
            ),
        ]
    );
}


function localizeSidebar(canonicalSidebar, lang) {
    return canonicalSidebar.map(
        (section) => ({
            text: sidebarLabels[lang][section.text],
            items: section.items.map(
                ({ link }) => {
                    const page = link.endsWith("/") ? `${link}index` : link;
                    const source = readFileSync(new URL(`../${lang}${page}.md`, import.meta.url), "utf8");
                    const titlePattern = /^# (.+)$/m;
                    const title = source.match(titlePattern)[1];

                    return { text: title, link: `/${lang}${link}` };
                }
            ),
        })
    );
}
