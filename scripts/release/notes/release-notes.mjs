import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { join, resolve } from "node:path";
import { git, resolveCommit, reviewMaterial, selectBaseline, versionParts } from "./evidence/release-notes-range.mjs";
import { collectReleaseContext } from "./evidence/release-notes-context.mjs";
import { generateReleaseNotes } from "./generation/generate-release-notes.mjs";
import { renderReleaseDraft } from "./release-notes-record.mjs";
import { assertReleaseWorktree } from "../release-worktree.mjs";


export async function prepareReleaseNotes(
    { version, releases, previousTag, cwd = process.cwd(), generate = generateReleaseNotes, replace = false, progress }
) {
    if (replace)
        assertReleaseWorktree(version, cwd);
    else
        assert.equal(git(["status", "--porcelain"], cwd), "", "Commit or stash changes before preparing release notes.");

    const sourceCommit = resolveCommit("HEAD", cwd);
    const baseline = selectBaseline({ releases, version, sourceCommit, previousTag, cwd });
    const record = {
        version,
        ...baseline,
        sourceCommit,
        reviewed: false,
        maintenanceOnly: false,
        entries: [],
        security: false,
        securityReason: "",
        securityCommits: []
    };
    const material = reviewMaterial(record, cwd);
    const destination = join(cwd, "release-notes", `${version}.json`);
    const original = replace ? readFileSync(destination, "utf8") : undefined;
    assert(replace || !existsSync(destination), "Notes already exist for this version. Review them or remove the unfinished record before retrying.");
    if (generate)
        Object.assign(record, await generateDraftEntries(record, generate, cwd, progress));

    assert.equal(resolveCommit("HEAD", cwd), sourceCommit, "The source changed during generation. Rerun release.");
    const backupPath = saveReleaseDraft(destination, record, original, cwd);
    const reviewPath = git(["rev-parse", "--git-path", `release-notes-${version}-review.txt`], cwd);
    const instructions = "Review the proposed wording; inspect cited diffs for claims needing closer review. " +
        "Combine related visible changes; omit internal or reverted effects.\n";
    writeFileSync(resolve(cwd, reviewPath), instructions + material, "utf8");

    return { record, reviewPath, backupPath };
}


async function generateDraftEntries(record, generate, cwd, progress) {
    const evidence = collectReleaseContext(record, { cwd });
    const draft = await generate({ ...evidence, progress });
    renderReleaseDraft(draft, new Set(evidence.commits));

    return {
        maintenanceOnly: draft.maintenanceOnly,
        entries: draft.entries,
        security: draft.security,
        securityReason: draft.securityReason,
        securityCommits: draft.securityCommits,
    };
}


function saveReleaseDraft(destination, record, original, cwd) {
    let backupPath;
    if (original !== undefined) {
        assertReleaseWorktree(record.version, cwd);
        assert.equal(readFileSync(destination, "utf8"), original, "The draft changed during regeneration. Retry to preserve your edits.");
        backupPath = resolve(cwd, git(["rev-parse", "--git-path", `release-notes-${record.version}-${randomUUID()}.backup.json`], cwd));
        writeFileSync(backupPath, original, { flag: "wx" });
    }

    mkdirSync(join(cwd, "release-notes"), { recursive: true });
    writeFileSync(destination, `${JSON.stringify(record, null, 4)}\n`, { flag: original === undefined ? "wx" : "w" });

    return backupPath;
}


export async function previewComparison(version, tag, cwd = process.cwd(), progress) {
    versionParts(tag);
    const record = { version, previousTag: tag, previousCommit: resolveCommit(`refs/tags/${tag}`, cwd), sourceCommit: resolveCommit("HEAD", cwd) };
    const evidence = collectReleaseContext(record, { workingTree: true, cwd });
    const draft = await generateReleaseNotes({ ...evidence, progress });
    const body = renderReleaseDraft(draft, new Set(evidence.commits));
    const path = git(["rev-parse", "--git-path", "release-notes-preview.json"], cwd);
    writeFileSync(resolve(cwd, path), `${JSON.stringify({ ...record, ...draft, reviewed: false, preview: true }, null, 4)}\n`, "utf8");
    const print = progress?.print ?? console.log;
    print(body);
    print(`\nSuggested security classification: ${draft.security ? draft.securityReason : "ordinary release"}`);
    print(`\nGenerated preview including uncommitted work. Evidence: ${path}. This preview cannot be published.`);
}
