import assert from "node:assert/strict";
import test from "node:test";
import { checkElectronAudit } from "./audit-electron.mjs";


const lock = {
    packages: {
        "packages/electron": { devDependencies: { electron: "^43.4.1" } },
        "node_modules/electron": { version: "43.4.1" }
    }
};
const report = { auditReportVersion: 2, metadata: { dependencies: { dev: 10 } }, vulnerabilities: {} };
const blocked = /Update Electron/;


test(
    "Electron blocks high and critical releases even when npm classifies it as development tooling",
    () => {
        for (const severity of ["high", "critical"]) {
            const electron = { severity, via: [{ title: "Runtime issue", url: "https://example.test/advisory" }] };
            const messages = [];
            assert.throws(() => checkElectronAudit(lock, { ...report, vulnerabilities: { electron } }, (line) => messages.push(line)), blocked);
            assert(messages[0].includes("43.4.1"));
            assert(messages[1].includes("Runtime issue"));
        }
    }
);


test(
    "lower severity Electron findings remain visible and unrelated build tools do not block",
    () => {
        const vulnerabilities = { electron: { severity: "moderate", via: ["dependency"] }, tool: { severity: "critical" } };
        const messages = [];
        checkElectronAudit(lock, { ...report, vulnerabilities }, (line) => messages.push(line));
        assert(messages[0].includes("moderate"));
        assert(messages[1].includes("dependency"));
    }
);


test(
    "missing runtimes, registry errors and incomplete audits fail closed",
    () => {
        assert.throws(() => checkElectronAudit({}, report));
        assert.throws(() => checkElectronAudit(lock, { ...report, error: {} }));
        assert.throws(() => checkElectronAudit(lock, { ...report, metadata: { dependencies: { dev: 0 } } }));
        assert.throws(() => checkElectronAudit(lock, { ...report, vulnerabilities: { electron: {} } }));
    }
);
