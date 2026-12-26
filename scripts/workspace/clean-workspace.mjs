import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, readdirSync, realpathSync, rmdirSync, unlinkSync } from "node:fs";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cleanupLocations } from "./cleanup-locations.mjs";


export function cleanWorkspace({ root, dryRun = false, log = console.log }) {
    const workspace = realpathSync(root);
    const tracked = trackedFiles(workspace);
    const plan = { files: new Map(), directories: new Set() };
    for (const location of cleanupLocations(workspace))
        collectLocation(workspace, location, tracked, plan);

    let bytes = 0;
    for (const [path, size] of plan.files) {
        log(`${dryRun ? "Would remove" : "Removing"} ${relative(workspace, path)}`);
        if (!dryRun)
            unlinkSync(path);

        bytes += size;
    }

    if (!dryRun)
        removeEmptyDirectories(plan.directories);

    const result = { files: plan.files.size, bytes, dryRun };
    log(`${dryRun ? "Would remove" : "Removed"} ${result.files} files (${(bytes / 1024 / 1024).toFixed(1)} MiB).`);

    return result;
}


function trackedFiles(root) {
    const gitRoot = realpathSync(execFileSync("git", ["rev-parse", "--show-toplevel"], { cwd: root, encoding: "utf8" }).trim());
    if (gitRoot !== root)
        throw new Error("Cleanup must target the repository root.");

    const output = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });

    const nullCharacter = String.fromCharCode(0);

    return new Set(output.split(nullCharacter).filter(Boolean));
}


function collectLocation(root, location, tracked, plan) {
    const target = resolve(root, location.path);
    const parts = relative(root, target).split(sep);
    if (isAbsolute(relative(root, target)) || parts[0] === ".." || parts[0] === ".git")
        throw new Error("Cleanup target is outside the allowed workspace.");

    let ancestor = root;
    for (const part of parts) {
        ancestor = join(ancestor, part);
        if (!existsSync(ancestor) || lstatSync(ancestor).isSymbolicLink())
            return;
    }

    collectArtifacts(root, target, target, location.accepts, tracked, plan);
}


function collectArtifacts(root, target, base, accepts, tracked, plan) {
    const info = lstatSync(target);
    if (info.isSymbolicLink())
        return;

    if (info.isDirectory()) {
        collectDirectoryArtifacts(root, target, base, accepts, tracked, plan);
        return;
    }

    const localPath = relative(base, target).split(sep).join("/");
    const repositoryPath = relative(root, target).split(sep).join("/");
    if (info.isFile() && !tracked.has(repositoryPath) && (!accepts || accepts(localPath)))
        plan.files.set(target, info.size);
}


function collectDirectoryArtifacts(root, target, base, accepts, tracked, plan) {
    for (const entry of readdirSync(target)) {
        if (entry !== "node_modules" && entry !== ".git")
            collectArtifacts(root, join(target, entry), base, accepts, tracked, plan);
    }

    if (!accepts)
        plan.directories.add(target);
}


function removeEmptyDirectories(directories) {
    for (const path of [...directories].sort((left, right) => right.length - left.length)) {
        if (readdirSync(path).length === 0)
            rmdirSync(path);
    }
}


function runCleanup() {
    const args = process.argv.slice(2);
    if (args.some((arg) => arg !== "--dry-run"))
        throw new Error("Usage: npm run clean -- [--dry-run]");

    const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
    cleanWorkspace({ root, dryRun: args.includes("--dry-run") });
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    runCleanup();
