import assert from "node:assert/strict";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";


const severities = new Set(["info", "low", "moderate", "high", "critical"]);


export function checkElectronAudit(lock, report, print = console.log) {
    const packages = lock.packages;
    const runtime = packages?.["packages/electron/node_modules/electron"] ?? packages?.["node_modules/electron"];
    assert(packages?.["packages/electron"]?.devDependencies?.electron && runtime?.version, "Missing locked Electron runtime.");
    assert(
        report?.auditReportVersion === 2 && !report.error && report.metadata?.dependencies?.dev > 0 &&
            report.vulnerabilities && typeof report.vulnerabilities === "object" && !Array.isArray(report.vulnerabilities),
        "Incomplete npm audit report. Cannot verify Electron."
    );
    const finding = report.vulnerabilities.electron;
    const label = `Electron ${runtime.version}`;
    if (!finding) {
        print(`${label}: no known vulnerabilities reported by npm.`);
        return;
    }

    assert(severities.has(finding.severity) && Array.isArray(finding.via), "Invalid Electron audit result.");
    print(`${label}: ${finding.severity} severity.`);
    for (const advisory of finding.via)
        print(typeof advisory === "string" ? `Affected through ${advisory}` : `${advisory.title} ${advisory.url}`);

    assert(!["high", "critical"].includes(finding.severity), "Update Electron before releasing and rerun npm run audit:shipped.");
}


function auditElectron() {
    const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
    const output = execSync(
        "npm audit --workspace @skladno/electron --include=dev --json --audit-level=none",
        { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 }
    );
    checkElectronAudit(lock, JSON.parse(output));
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    try {
        auditElectron();
    } catch (error) {
        console.error(error instanceof assert.AssertionError ? error.message : "Electron audit failed. Check npm registry access and retry.");
        process.exitCode = 1;
    }
