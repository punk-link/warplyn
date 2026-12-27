import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";

import forgeConfig from "../../packages/electron/forge.config.js";


test(
    "desktop packaging excludes test sources and outputs while retaining runtime and native assets",
    () => {
        const ignored = (path) => forgeConfig.packagerConfig.ignore.some((pattern) => pattern.test(path));
        for (const path of [
            "/tests",
            "/tests/presentation/main.test.ts",
            "/dist-tests/tests/main.test.js",
            "/test-support/fixture.ts",
            "/dist-test-support/fixture.js",
            "/tsconfig.test.json"
        ])
            assert.equal(ignored(path), true, path);

        for (const path of ["/dist/main.js", "/dist/preload.cjs", "/assets/icon.png", "/package.json", "/node_modules/@napi-rs/keyring/index.js"])
            assert.equal(ignored(path), false, path);
    }
);


test(
    "Windows executable metadata uses a numeric version without changing package identity",
    () => {
        const root = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
        if (process.platform === "win32")
            assert.equal(forgeConfig.packagerConfig.appVersion, root.version.split("-")[0]);

        assert(forgeConfig.makers[0].config.setupExe.includes(root.version));
    }
);


test(
    "the Debian launcher uses Electron's packaged executable",
    () => {
        const debMaker = forgeConfig.makers.find(({ name }) => name === "@electron-forge/maker-deb");

        assert.equal(debMaker?.config.options.bin, forgeConfig.packagerConfig.executableName);
        assert.ok(debMaker.config.options.icon.scalable.endsWith("warplyn.svg"));
    }
);

test(
    "Linux verification and release stay on the acceptance baseline and retain evidence",
    () => {
        const release = readFileSync(new URL("../../.github/workflows/electron-linux.yml", import.meta.url), "utf8");
        const verification = readFileSync(new URL("../../.github/workflows/desktop-verification.yml", import.meta.url), "utf8");
        const workflow = release + verification;

        const acceptanceRunner = /runs-on: ubuntu-22\.04/g;
        assert.equal(workflow.match(acceptanceRunner)?.length, 2);
        assert.ok(workflow.includes("desktop-file-validate"));
        assert.ok(workflow.includes("sha256sum"));
        assert.ok(workflow.includes("if: always()"));
        assert.ok(!workflow.includes("--no-sandbox"));
    }
);
