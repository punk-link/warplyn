import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import { landingLanguagesPlugin } from "./localization/landing-languages-plugin.mjs";
import { legacyGuideRoutePlugin } from "./build/legacy-guide-route-plugin.mjs";

export default defineConfig(
    {
        plugins: [landingLanguagesPlugin(), legacyGuideRoutePlugin()],
        build: {
            rollupOptions: {
                input: {
                    home: fileURLToPath(new URL("./index.html", import.meta.url)),
                    plans: fileURLToPath(new URL("./plans.html", import.meta.url)),
                },
            },
        },
    }
);
