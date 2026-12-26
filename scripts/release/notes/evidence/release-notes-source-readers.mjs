import { lstatSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { git } from "./release-notes-range.mjs";
import { releaseGitEvidence } from "./release-notes-git-evidence.mjs";


function readWorkingSource(path, cwd) {
    try {
        const absolute = join(cwd, path);
        return lstatSync(absolute).isSymbolicLink() ? "" : readFileSync(absolute, "utf8");
    } catch (error) {
        if (error.code === "ENOENT")
            return "";

        throw error;
    }
}


export function releaseSourceReaders(record, { cwd, workingTree }) {
    const snapshots = new Map();
    const historical = (ref, path) => {
        const key = JSON.stringify([ref, path]);
        if (!snapshots.has(key)) {
            const exists = git(["ls-tree", "--name-only", ref, "--", path], cwd);
            snapshots.set(key, exists ? releaseGitEvidence(["show", `${ref}:${path}`], cwd) : "");
        }

        return snapshots.get(key);
    };
    const current = (path) => workingTree ? readWorkingSource(path, cwd) : historical(record.sourceCommit, path);

    return { historical, current };
}
