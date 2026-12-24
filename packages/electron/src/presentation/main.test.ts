import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { getBuiltInSkillRoot } from "./desktop-skill-path.js";
import { getAssistantInstructionRoot } from "./desktop-instruction-path.js";


test(
    "development and packaged Electron resolve built-in Skills from application roots",
    () => {
        const appPath = fileURLToPath(new URL("../../", import.meta.url));
        const resourcesPath = resolve(appPath, "test-resources");
        const root = getBuiltInSkillRoot({ packaged: false, appPath, resourcesPath });
        assert.ok(existsSync(root), "Development Skills must be available after bundling");
        const packages = readdirSync(root);
        assert.ok(packages.includes("skill-creator"));
        for (const directory of packages)
            assert.ok(existsSync(join(root, directory, "SKILL.md")));

        assert.equal(getBuiltInSkillRoot({ packaged: true, appPath, resourcesPath }), join(resourcesPath, "built-in"));
    }
);


test(
    "development and packaged Electron resolve Assistant guidance from application roots",
    () => {
        const appPath = resolve("workspace", "packages", "electron");
        const resourcesPath = resolve("workspace", "resources");

        assert.equal(
            getAssistantInstructionRoot({ packaged: false, appPath, resourcesPath }),
            resolve("workspace", "packages", "server", "src", "application", "assistant", "instructions"),
        );
        assert.equal(
            getAssistantInstructionRoot({ packaged: true, appPath, resourcesPath }),
            join(resourcesPath, "instructions"),
        );
    }
);


test(
    "desktop shell does not install native menu chrome",
    () => {
        const source = readFileSync(new URL("main.ts", import.meta.url), "utf8");

        const menuSetapplicationmenuNullPattern = /Menu\.setApplicationMenu\(null\)/;
        assert.match(source, menuSetapplicationmenuNullPattern);
    }
);


test(
    "updating bypasses the ordinary Draft-checkpoint close flow after teardown",
    () => {
        const source = readFileSync(new URL("main.ts", import.meta.url), "utf8");

        const windowCloseEventPattern = /window\.on\(\s*"close",\s*\(event\) => \{\s+if \(closing\)\s+return;/;
        assert.match(source, windowCloseEventPattern);
        const applicationDatabaseClosePattern = /application\.database\.close\(\);\s+closing = true;/;
        assert.match(source, applicationDatabaseClosePattern);
    }
);
