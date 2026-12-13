import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { compactDependencyChange } from "./release-notes-dependency-context.mjs";
import { collectReleaseContext } from "./release-notes-context.mjs";
import { releaseGitEvidence } from "./release-notes-git-evidence.mjs";
import { git, resolveCommit } from "./release-notes-range.mjs";


// Product scenarios: application.release-summary-evidence
function compact(before, after) {
    const read = (packages) => () => JSON.stringify({ name: "warplyn", lockfileVersion: 3, packages });
    return JSON.parse(compactDependencyChange("package-lock.json", read(before), read(after)));
}


function repository(t) {
    const cwd = mkdtempSync(join(tmpdir(), "warplyn-compaction-test-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    git(["init", "--initial-branch=main"], cwd);
    git(["config", "user.name", "Release test"], cwd);
    git(["config", "user.email", "release@example.test"], cwd);
    git(["config", "commit.gpgsign", "false"], cwd);
    return cwd;
}


function commit(cwd, message) {
    git(["add", "."], cwd);
    git(["commit", "-m", message], cwd);
    return resolveCommit("HEAD", cwd);
}


test("lockfile compaction retains versions, removals, registry, scripts, and checksum-only changes", () => {
    const packageA = { version: "1.0.0", resolved: "https://registry.example/a", integrity: "original", hasInstallScript: false };
    const result = compact({ "node_modules/a": packageA, "node_modules/removed": { version: "1" } }, {
        "node_modules/a": { ...packageA, version: "2.0.0", resolved: "https://other.example/a", hasInstallScript: true },
        "node_modules/added": { version: "1" },
    });
    const update = result.packages.find((item) => item.path === "node_modules/a");
    assert.equal(update.before.version, "1.0.0");
    assert.equal(update.after.version, "2.0.0");
    assert.equal(update.after.resolved, "https://other.example/a");
    assert.equal(update.after.hasInstallScript, true);
    assert.equal(result.packages.find((item) => item.path === "node_modules/removed").after, null);
    assert.equal(result.packages.find((item) => item.path === "node_modules/added").before, null);
    const checksums = compact({ a: packageA }, { a: { ...packageA, integrity: "changed" } });
    assert.equal(checksums.integrityOnly, 1);
    assert.equal(checksums.packages[0].integrityChanged, true);
    assert(!JSON.stringify(result).includes('"integrity":'));
});


test("formatting-only dependency changes disappear and unsupported lockfiles retain their raw diff", () => {
    const unchanged = compact({ a: { version: "1", dev: true } }, { a: { dev: true, version: "1" } });
    assert.deepEqual(unchanged.packages, []);
    const invalid = () => "not JSON";
    assert.equal(compactDependencyChange("package-lock.json", invalid, invalid), undefined);
    const legacy = () => JSON.stringify({ lockfileVersion: 1, dependencies: { a: { version: "1" } } });
    assert.equal(compactDependencyChange("package-lock.json", legacy, legacy), undefined);
    assert.equal(compactDependencyChange("packages/web/src/code.ts", invalid, invalid), undefined);
});


test("collection compacts a lockfile beyond the old Git buffer and keeps net and pending comparisons separate", (t) => {
    const cwd = repository(t);
    const path = join(cwd, "package-lock.json");
    const lock = { name: "warplyn", lockfileVersion: 3, packages: { a: { version: "1", integrity: "x".repeat(17 * 1024 * 1024) } } };
    writeFileSync(path, JSON.stringify(lock));
    const previousCommit = commit(cwd, "Dependency baseline");
    lock.packages.a.version = "2";
    writeFileSync(path, JSON.stringify(lock));
    const sourceCommit = commit(cwd, "Dependency update");
    lock.packages.a.version = "3";
    writeFileSync(path, JSON.stringify(lock));
    const { context } = collectReleaseContext({ previousCommit, sourceCommit, previousTag: "v1.0.0", version: "1.0.1" }, { cwd, workingTree: true });
    const change = context.changes.find((item) => item.path === "package-lock.json");
    const net = JSON.parse(change.patch).packages[0];
    const pending = JSON.parse(change.uncommittedPatch).packages[0];
    assert.equal(net.before.version, "1");
    assert.equal(net.after.version, "3");
    assert.equal(pending.before.version, "2");
    assert.equal(pending.after.version, "3");
    assert(JSON.stringify(context).length < 5000);
});


test("public source evidence beyond two million characters remains available for cascade review", (t) => {
    const cwd = repository(t);
    const directory = join(cwd, "packages/web/src");
    mkdirSync(directory, { recursive: true });
    const path = join(directory, "feature.ts");
    writeFileSync(path, "export const enabled = false;\n");
    const previousCommit = commit(cwd, "Baseline");
    const content = "export const enabled = true;\n" + "// public source\n".repeat(140_000);
    writeFileSync(path, content);
    const sourceCommit = commit(cwd, "Large public source change");
    assert.equal(releaseGitEvidence(["show", `${sourceCommit}:packages/web/src/feature.ts`], cwd), content.trim());
    const { context } = collectReleaseContext({ previousCommit, sourceCommit, previousTag: "v1.0.0", version: "1.0.1" }, { cwd });
    assert(JSON.stringify(context).length > 2_000_000);
    assert(context.changes[0].patch.includes("export const enabled = true"));
});
