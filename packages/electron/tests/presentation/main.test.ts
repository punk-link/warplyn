import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import test from "node:test";
import { EventEmitter } from "node:events";
import type { BrowserWindow } from "electron";
import { fileURLToPath } from "node:url";

import { getAssistantInstructionRoot } from "../../src/presentation/desktop-instruction-path.js";
import { getBuiltInSkillRoot } from "../../src/presentation/desktop-skill-path.js";
import { registerMainWindowLifecycle } from "../../src/presentation/register-main-window-events.js";


test(
    "development and packaged Electron resolve built-in Skills from application roots",
    () => {
        const appPath = fileURLToPath(new URL("../..", import.meta.url));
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
        const source = readFileSync(new URL("../../src/presentation/main.ts", import.meta.url), "utf8");

        const menuSetapplicationmenuNullPattern = /Menu\.setApplicationMenu\(null\)/;
        assert.match(source, menuSetapplicationmenuNullPattern);
    }
);


test(
    "updating bypasses the ordinary Draft-checkpoint close flow after teardown",
    () => {
        const source = readFileSync(new URL("../../src/presentation/main.ts", import.meta.url), "utf8");

        const closingStateBindingPattern = /isClosing: \(\) => closing/;
        assert.match(source, closingStateBindingPattern);
        const applicationDatabaseClosePattern = /application\.database\.close\(\);\s+closing = true;/;
        assert.match(source, applicationDatabaseClosePattern);

        const window = new EventEmitter();
        let closing = false;
        let prevented = 0;
        let quitRequests = 0;
        registerMainWindowLifecycle(
            window as unknown as BrowserWindow,
            "unused-state.json",
            {
                isClosing: () => closing,
                quit: async () => {
                    quitRequests++;
                },
                closed: () => undefined,
            }
        );
        const event = {
            preventDefault: () => {
                prevented++;
            }
        };
        window.emit("close", event);
        assert.equal(prevented, 1);
        assert.equal(quitRequests, 1);
        closing = true;
        window.emit("close", event);
        assert.equal(prevented, 1);
        assert.equal(quitRequests, 1);
    }
);
