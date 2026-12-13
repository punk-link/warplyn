import { isDeepStrictEqual } from "node:util";


function lockEntries(content) {
    if (!content)
        return { packages: {}, metadata: {} };

    const lock = JSON.parse(content);
    if (!lock.packages || lock.lockfileVersion < 2)
        return null;

    const metadata = Object.fromEntries(Object.entries(lock).filter(([key]) => key !== "packages" && key !== "dependencies"));
    return { packages: lock.packages, metadata };
}


function packageMeaning(value) {
    if (!value)
        return null;

    const meaning = { ...value };
    delete meaning.integrity;
    return meaning;
}


function packageDifference(name, before, after) {
    const previous = packageMeaning(before[name]);
    const current = packageMeaning(after[name]);
    const integrityChanged = before[name]?.integrity !== after[name]?.integrity;
    if (!isDeepStrictEqual(previous, current))
        return { path: name, before: previous, after: current, integrityChanged };

    if (integrityChanged)
        return { path: name, version: current?.version, integrityChanged: true, integrityOnly: true };

    return undefined;
}


export function compactDependencyChange(path, readBefore, readAfter) {
    if (path !== "package-lock.json")
        return undefined;

    let before;
    let after;
    try {
        before = lockEntries(readBefore(path));
        after = lockEntries(readAfter(path));
    } catch {
        return undefined;
    }

    if (!before || !after)
        return undefined;

    const names = [...new Set([...Object.keys(before.packages), ...Object.keys(after.packages)])].sort();
    const packages = names.map((name) => packageDifference(name, before.packages, after.packages)).filter(Boolean);
    const integrityOnly = packages.filter((item) => item.integrityOnly).length;
    return JSON.stringify({ format: "lockfile-package-changes", metadata: { before: before.metadata, after: after.metadata }, integrityOnly, packages });
}
