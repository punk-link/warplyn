import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { collectReleaseContext } from "./release-notes-context.mjs";
import { releaseGitEvidence } from "./release-notes-git-evidence.mjs";
import { git, resolveCommit } from "./release-notes-range.mjs";


// Product scenarios: application.release-summary-evidence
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


test(
    "verification distinguishes relocated source from newly introduced behavior without exposing excluded originals",
    (t) => {
        const cwd = repository(t);
        mkdirSync(join(cwd, "packages/web/src"), { recursive: true });
        writeFileSync(join(cwd, "packages/web/src/links.ts"), "export const protocols = ['https'];\n");
        writeFileSync(join(cwd, "excluded.ts"), "export const enabled = true;\n");
        const previousCommit = commit(cwd, "Baseline");
        git(["mv", "packages/web/src/links.ts", "packages/web/src/renderer.ts"], cwd);
        git(["mv", "excluded.ts", "packages/web/src/enabled.ts"], cwd);
        const sourceCommit = commit(cwd, "Move modules");
        const { renameDiff } = collectReleaseContext({ previousCommit, sourceCommit }, { cwd });
        assert(renameDiff("packages/web/src/renderer.ts").includes("rename from packages/web/src/links.ts"));
        assert.equal(renameDiff("packages/web/src/enabled.ts"), undefined);
    }
);


test(
    "large lockfiles are excluded from committed and working-tree evidence rather than compacted",
    (t) => {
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
        assert.deepEqual(context.changes, []);
        assert.equal(context.history, "");
    }
);


test(
    "public source evidence beyond two million characters remains available for cascade review",
    (t) => {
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
    }
);
