import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { git, releaseCommits } from "./release-notes-range.mjs";
import { productReleaseChanges } from "./release-notes-product-context.mjs";
import { compactLocaleChanges } from "./release-notes-locale-context.mjs";
import { compactDependencyChange } from "./release-notes-dependency-context.mjs";
import { releaseGitEvidence } from "./release-notes-git-evidence.mjs";
import { releaseSourceReaders } from "./release-notes-source-readers.mjs";


const publicSourcePattern = /^(?:packages\/[^/]+\/src\/|product-model\/areas\/|site\/user-docs\/|scripts\/|\.github\/workflows\/|README\.md$)/;
const textExtensionPattern = /\.(?:[cm]?[jt]sx?|json|md|html|css|ya?ml)$/;
const dependencyManifestPattern = /^(?:package(?:-lock)?\.json|packages\/[^/]+\/package\.json)$/;
const excludedSourcePattern = /(?:\.(?:test|spec)\.|\/(?:test-support|fixtures|dist|out|node_modules|\.vitepress)\/)/;
const nullSeparator = "\0";


function publicSource(path) {
    return (publicSourcePattern.test(path) || dependencyManifestPattern.test(path)) && textExtensionPattern.test(path) && !excludedSourcePattern.test(path);
}


function sourcePatch(path, record, { cwd, workingTree, readers, comparison }) {
    if (path.startsWith("product-model/areas/"))
        return JSON.stringify(productReleaseChanges(path, record, { workingTree, cwd }));

    const dependency = compactDependencyChange(path, (file) => readers.historical(record.previousCommit, file), readers.current);
    return dependency ?? releaseGitEvidence(["diff", "--no-ext-diff", "--no-textconv", "--unified=2", ...comparison, "--", path], cwd);
}


function appendWorkingTreeSources(changes, commits, cwd) {
    commits.push("working-tree");
    const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"], cwd).split(nullSeparator).filter(publicSource);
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
    const history = releaseGitEvidence(["-c", "core.quotepath=false", "log", "--reverse", "--format=%H %s", "--name-only", range], cwd);
    const comparison = workingTree ? [record.previousCommit] : [record.previousCommit, record.sourceCommit];
    const paths = git(["diff", "--name-only", "-z", ...comparison, "--"], cwd).split(nullSeparator).filter(publicSource);
    const pendingPaths = workingTree ? git(["diff", "--name-only", "-z", record.sourceCommit, "--"], cwd).split(nullSeparator) : [];
    const pending = new Set(pendingPaths);
    const readers = releaseSourceReaders(record, { cwd, workingTree });
    const { historical, current } = readers;
    const changes = paths.map((path) => ({ path,
        patch: sourcePatch(path, record, { cwd, workingTree, readers, comparison }),
        ...(pending.has(path) ? {
            uncommittedPatch: sourcePatch(path, { ...record, previousCommit: record.sourceCommit },
                { cwd, workingTree, readers, comparison: [record.sourceCommit] }),
        } : {}),
    }));
    if (workingTree)
        appendWorkingTreeSources(changes, commits, cwd);

    const compact = (items, ref) => compactLocaleChanges(items, (path) => historical(ref, path), current).map((change) => {
        const patch = compactDependencyChange(change.path, (path) => historical(ref, path), current);
        return patch === undefined ? change : { ...change, patch };
    });
    const compacted = compact(changes, record.previousCommit);
    if (workingTree)
        attachPendingSummaries(compacted, changes, compact, record.sourceCommit);

    const context = { previousTag: record.previousTag, version: record.version,
        previousCommit: record.previousCommit, sourceCommit: record.sourceCommit, history, changes: compacted };
    const size = JSON.stringify(context).length;
    const largest = compacted.map((change) => ({ path: change.path, size: JSON.stringify(change).length }))
        .sort((a, b) => b.size - a.size).slice(0, 5).map((change) => `${change.path}: ${change.size}`).join(", ");
    console.log(`Release context: ${record.previousTag} (${record.previousCommit}) -> ${record.sourceCommit}` +
        `${workingTree ? " + working tree" : ""}; ${commits.length} commits; ${size} characters. Largest: ${largest}`);
    return { context, commits, cwd };
}
