import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { git, releaseCommits } from "./release-notes-range.mjs";
import { productReleaseChanges } from "./release-notes-product-context.mjs";
import { compactLocaleChanges } from "./release-notes-locale-context.mjs";
import { releaseGitEvidence } from "./release-notes-git-evidence.mjs";
import { releaseSourceReaders } from "./release-notes-source-readers.mjs";
import { isReleaseEvidencePath, releaseEvidenceHistory } from "./release-notes-evidence-policy.mjs";


const nullSeparator = "\0";


function sourcePatch(path, record, { cwd, workingTree, comparison }) {
    if (path.startsWith("product-model/areas/"))
        return JSON.stringify(productReleaseChanges(path, record, { workingTree, cwd }));

    return releaseGitEvidence(["diff", "--no-ext-diff", "--no-textconv", "--unified=2", ...comparison, "--", path], cwd);
}


function appendWorkingTreeSources(changes, commits, cwd) {
    commits.push("working-tree");
    const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"], cwd).split(nullSeparator).filter(isReleaseEvidencePath);
    for (const path of untracked) {
        const absolute = join(cwd, path);
        if (!lstatSync(absolute).isSymbolicLink())
            changes.push({ path, workingTree: true, patch: `New working-tree file:\n${readFileSync(absolute, "utf8")}` });
    }
}


function attachPendingSummaries(compacted, changes, compact, sourceCommit) {
    const pendingChanges = changes.filter((change) => change.uncommittedPatch)
        .map((change) => ({ path: change.path, patch: change.uncommittedPatch }));
    for (const summary of compact(pendingChanges, sourceCommit)) {
        const existing = compacted.find((change) => change.path === summary.path);
        if (existing)
            existing.uncommittedPatch = summary.patch;
        else
            compacted.push({ ...summary, uncommittedPatch: summary.patch });
    }
}


export function collectReleaseContext(record, { workingTree = false, cwd = process.cwd() } = {}) {
    const range = `${record.previousCommit}..${record.sourceCommit}`;
    const commits = releaseCommits(record.previousCommit, record.sourceCommit, cwd);
    const history = releaseEvidenceHistory(
        releaseGitEvidence(
            ["-c", "core.quotepath=false", "log", "--reverse", "--format=%H %s", "--name-only", range],
            cwd
        )
    );
    const comparison = workingTree ? [record.previousCommit] : [record.previousCommit, record.sourceCommit];
    const paths = git(["diff", "--name-only", "-z", ...comparison, "--"], cwd).split(nullSeparator).filter(isReleaseEvidencePath);
    const pendingPaths = workingTree ? git(["diff", "--name-only", "-z", record.sourceCommit, "--"], cwd).split(nullSeparator) : [];
    const pending = new Set(pendingPaths);
    const readers = releaseSourceReaders(record, { cwd, workingTree });
    const { historical, current } = readers;
    const changes = paths.map(
        (path) => ({
            path,
            patch: sourcePatch(path, record, { cwd, workingTree, comparison }),
            ...(pending.has(path) ? {
                uncommittedPatch: sourcePatch(
                    path,
                    { ...record, previousCommit: record.sourceCommit },
                    { cwd, workingTree, comparison: [record.sourceCommit] }
                ),
            } : {}),
        })
    );
    if (workingTree)
        appendWorkingTreeSources(changes, commits, cwd);

    const compact = (items, ref) => compactLocaleChanges(items, (path) => historical(ref, path), current);
    const compacted = compact(changes, record.previousCommit);
    if (workingTree)
        attachPendingSummaries(compacted, changes, compact, record.sourceCommit);

    const context = {
        previousTag: record.previousTag,
        version: record.version,
        previousCommit: record.previousCommit,
        sourceCommit: record.sourceCommit,
        history,
        changes: compacted
    };
    reportReleaseContext(context, commits, workingTree);

    const previousSource = (path) => historical(record.previousCommit, path);

    return { context, commits, cwd, renameDiff: renameDiffReader(comparison, cwd), previousSource };
}


function renameDiffReader(comparison, cwd) {
    const fields = git(["diff", "--find-renames", "--name-status", "-z", ...comparison, "--"], cwd).split(nullSeparator);
    const originals = new Map();
    for (let index = 0; index < fields.length - 1;) {
        const status = fields[index++];
        const before = fields[index++];
        if (!status.startsWith("R"))
            continue;

        const after = fields[index++];
        if (isReleaseEvidencePath(before) && isReleaseEvidencePath(after))
            originals.set(after, before);
    }

    const cache = new Map();

    return (path) => {
        if (!originals.has(path))
            return undefined;

        if (!cache.has(path)) {
            const args = ["diff", "--no-ext-diff", "--no-textconv", "--find-renames", "--unified=2", ...comparison, "--", originals.get(path), path];
            const patch = releaseGitEvidence(args, cwd);
            cache.set(path, JSON.stringify(patch).length <= 48_000 ? patch : { previousPath: originals.get(path) });
        }

        return cache.get(path);
    };
}


function reportReleaseContext(context, commits, workingTree) {
    const { previousTag, previousCommit, sourceCommit, changes } = context;
    const size = JSON.stringify(context).length;
    const largest = changes.map((change) => ({ path: change.path, size: JSON.stringify(change).length }))
        .sort((a, b) => b.size - a.size).slice(0, 5).map((change) => `${change.path}: ${change.size}`).join(", ");
    console.log(
        `Release context: ${previousTag} (${previousCommit}) -> ${sourceCommit}` +
        `${workingTree ? " + working tree" : ""}; ${commits.length} commits; ${size} characters. Largest: ${largest}`
    );
}
