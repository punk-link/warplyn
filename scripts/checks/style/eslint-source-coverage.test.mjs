import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { ESLint } from "eslint";


const root = fileURLToPath(new URL("../../../", import.meta.url));


test(
    "ESLint applies project rules to every supported source extension",
    async () => {
        const eslint = new ESLint({ cwd: root });
        for (const extension of ["js", "jsx", "mjs", "cjs", "ts", "tsx", "mts", "cts"]) {
            const config = await eslint.calculateConfigForFile(`scripts/coverage-example.${extension}`);
            assert.equal(config?.rules["project-style/conditional-braces"][0], 2, extension);
            assert.equal(config?.rules["@typescript-eslint/max-params"][0], 2, extension);
        }
    }
);


test(
    "ESLint excludes generated VitePress modules while retaining authored theme code",
    async () => {
        const eslint = new ESLint({ cwd: root });
        assert.equal(await eslint.isPathIgnored("site/user-docs/.vitepress/.temp/app.js"), true);
        assert.equal(await eslint.isPathIgnored("site/user-docs/.vitepress/theme/index.ts"), false);
    }
);
