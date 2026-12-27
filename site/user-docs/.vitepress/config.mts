import { defineConfig } from "vitepress";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { guideLocales } from "./locales.mjs";
import { guideSidebar } from "./guide-sidebar.mjs";

const guideRoot = fileURLToPath(new URL("../", import.meta.url));
const guideLanguageCodes = ["de", "es", "fr", "it", "ja", "ko", "pl", "pt-BR", "ru", "zh-CN"];
const markdownExtensionPattern = /\.md$/;
const guideLanguagePrefixPattern = new RegExp(`^(?:${guideLanguageCodes.join("|")})/`);

export default defineConfig(
    {
        title: "Warplyn user guide",
        description: "Installation, user guides, settings, and reference for Warplyn.",
        base: "/docs/",
        outDir: "../public/docs",
        locales: guideLocales(guideSidebar),
        markdown: {
            theme: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" },
        },
        transformHead({ pageData, title, description }) {
            const relativePath = pageData.relativePath;
            const url = `https://warplyn.com/docs/${relativePath.replace(markdownExtensionPattern, ".html")}`;
            const languageAlternates = getLanguageAlternates(relativePath);

            return [
                ["link", { rel: "canonical", href: url }],
                ...languageAlternates.map(
                    ([language, path]) => [
                        "link",
                        {
                            rel: "alternate",
                            hreflang: language,
                            href: `https://warplyn.com/docs/${path.replace(markdownExtensionPattern, ".html")}`,
                        }
                    ]
                ),
                ...(languageAlternates.length > 0 ? [
                    [
                        "link",
                        {
                            rel: "alternate",
                            hreflang: "x-default",
                            href: `https://warplyn.com/docs/${languageAlternates[0][1].replace(markdownExtensionPattern, ".html")}`,
                        }
                    ]
                ] : []),
                ["meta", { property: "og:type", content: "website" }],
                ["meta", { property: "og:site_name", content: "Warplyn" }],
                ["meta", { property: "og:url", content: url }],
                ["meta", { property: "og:title", content: title }],
                ["meta", { property: "og:description", content: description }],
                ["meta", { name: "twitter:title", content: title }],
                ["meta", { name: "twitter:description", content: description }],
            ];
        },
        head: [
            ["meta", { property: "og:image", content: "https://warplyn.com/docs/images/editorial-assistant-example.png" }],
            ["meta", { property: "og:image:alt", content: "Warplyn desktop workspace with an Article and an Editorial Assistant revision request." }],
            ["meta", { name: "twitter:card", content: "summary_large_image" }],
            ["meta", { name: "twitter:image", content: "https://warplyn.com/docs/images/editorial-assistant-example.png" }],
            ["meta", { name: "robots", content: "max-image-preview:large" }],
            ["meta", { name: "msvalidate.01", content: "E7950C41DDCE9E24A1BA991C6CF6451D" }],
            ["link", { rel: "icon", type: "image/svg+xml", href: "/docs/warplyn.svg" }],
        ],
        themeConfig: {
            logo: { src: "/warplyn.svg", alt: "" },
            nav: [
                { text: "Guide index", link: "/" },
                { text: "Warplyn", link: "../", target: "_self" },
            ],
            sidebar: guideSidebar,
        },
        appearance: true,
    }
);


function getLanguageAlternates(relativePath: string) {
    const englishPath = relativePath.replace(guideLanguagePrefixPattern, "");
    const translations = guideLanguageCodes
        .map((language) => [language, `${language}/${englishPath}`])
        .filter(([, path]) => existsSync(`${guideRoot}${path}`));

    if (englishPath === relativePath && translations.length === 0)
        return [];

    return [["en", englishPath], ...translations];
}
