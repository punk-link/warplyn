const commitLinePattern = /^([a-f0-9]{40,64}) /;


export function releaseHistoryIndex(history = "") {
    const byPath = new Map();
    let commit;
    for (const line of history.split("\n")) {
        const match = commitLinePattern.exec(line);
        if (match) {
            commit = match[1];
        } else if (commit && line) {
            const ids = byPath.get(line) ?? new Set();
            ids.add(commit);
            byPath.set(line, ids);
        }
    }

    return byPath;
}


export function reviewCommitIds(input, all, index) {
    if (input.claim)
        return input.claim.commits;

    if (input.findings)
        return [...new Set(input.findings.flatMap((finding) => finding.commits))];

    if (!index.size)
        return all;

    const selected = new Set((input.changes ?? []).flatMap((change) => changeCommitIds(change, index)));

    return selected.size ? [...selected].filter((id) => all.includes(id)) : all;
}


function changeCommitIds(change, index) {
    const paths = change.sourcePaths ?? [change.path];
    const ids = paths.flatMap((path) => [...(index.get(path) ?? [])]);
    if (change.path === "(commit history)")
        ids.push(...historyChunkCommits(change.patch));

    if (change.section === "uncommittedPatch" || change.workingTree)
        ids.push("working-tree");

    return ids;
}


function historyChunkCommits(patch) {
    const commits = [];
    for (const line of patch.split("\n")) {
        const match = commitLinePattern.exec(line);
        if (match)
            commits.push(match[1]);
    }

    return commits;
}
