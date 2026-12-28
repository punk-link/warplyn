import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { classifiedReleaseVersion, readTaggedNotes, validateReleaseRecord } from "./notes/release-notes-record.mjs";
import { githubRepository, requireReleaseCI } from "./release-ci.mjs";
import { assertReleaseWorktree, reviewReleaseNotes } from "./notes/review/release-notes-review.mjs";
import { previewComparison } from "./notes/release-notes.mjs";
import { runReleaseStep } from "./release-progress.mjs";


const STABLE_VERSION = /^(\d+)\.(\d+)\.(\d+)$/;
const PREVIEW_VERSION = /^(\d+)\.(\d+)\.(\d+)-preview\.(\d+)(?:\.security)?$/;


export function nextReleaseVersion(currentVersion, preview, requestedVersion, existingVersions = []) {
    const current = currentVersion.match(PREVIEW_VERSION) ?? currentVersion.match(STABLE_VERSION);
    assert(current, `Current version ${currentVersion} is not a supported SemVer.`);

    if (!preview) {
        if (requestedVersion) {
            assert.match(requestedVersion, STABLE_VERSION, "Expected an x.y.z version.");
            return requestedVersion;
        }

        return current[4] === undefined
            ? `${current[1]}.${current[2]}.${Number(current[3]) + 1}`
            : `${current[1]}.${current[2]}.${current[3]}`;
    }

    const baseVersion = requestedVersion ?? (current[4] === undefined
        ? `${current[1]}.${current[2]}.${Number(current[3]) + 1}`
        : `${current[1]}.${current[2]}.${current[3]}`);
    assert.match(baseVersion, STABLE_VERSION, "Expected an x.y.z version.");
    const previewNumbers = existingVersions
        .map((version) => version.match(PREVIEW_VERSION))
        .filter((match) => match && `${match[1]}.${match[2]}.${match[3]}` === baseVersion)
        .map((match) => Number(match[4]));

    if (currentVersion.startsWith(`${baseVersion}-preview.`))
        previewNumbers.push(Number(current[4]));

    return `${baseVersion}-preview.${Math.max(0, ...previewNumbers) + 1}`;
}


function run(command, args, options = {}) {
    return new Promise(
        (resolve, reject) => {
            const child = spawn(command, args, { stdio: "inherit", ...options });
            let output = "";
            let errors = "";
            child.stdout?.setEncoding("utf8").on(
                "data",
                (chunk) => {
                    output += chunk;
                }
            );
            child.stderr?.setEncoding("utf8").on(
                "data",
                (chunk) => {
                    errors += chunk;
                }
            );
            child.on("error", reject);
            child.on(
                "close",
                (code, signal) => {
                    if (code === 0)
                        resolve(output);
                    else
                        reject(new Error(`${command} failed (${signal ?? code}). ${errors.trim()}`));
                }
            );
        }
    );
}


export function runNpm(args, options = {}) {
    return run("npm", args, { shell: process.platform === "win32", ...options });
}


async function assertReleaseTagAvailable(tag, execute) {
    const existing = (await execute("git", ["tag", "--list", tag], { stdio: "pipe" })).trim();
    assert(!existing, `Release tag ${tag} already exists. Inspect its commit and choose an unused version; existing tags are never replaced.`);
}


export async function release(
    args = process.argv.slice(2),
    { cwd = process.cwd(), runCommand = run, npm = runNpm,
        reviewNotes = reviewReleaseNotes, compareNotes = previewComparison } = {}
) {
    const { mode, requestedVersion, values } = parseReleaseArguments(args);
    const execute = (command, commandArgs, options = {}) => runCommand(command, commandArgs, { cwd, ...options });
    await runReleaseStep("Fetching release tags", () => execute("git", ["fetch", "origin", "--tags", "--quiet"]));
    if (values.resume)
        return resumeRelease(mode, cwd, execute);

    const draftVersion = await readNextReleaseVersion(cwd, mode, requestedVersion, execute);
    if (values.compare) {
        await runReleaseStep("Generating release comparison", (progress) => compareNotes(draftVersion, values.compare, cwd, progress));
        return;
    }

    await assertReleaseTagAvailable(`v${draftVersion}`, execute);

    const target = await releaseTarget(execute);

    await runReleaseStep("Auditing shipped dependencies", () => npm(["run", "audit:shipped"], { cwd }));
    const record = await reviewNotes({ version: draftVersion, previousTag: values["previous-tag"], manual: values.manual, cwd });
    const candidate = await verifyReleaseCandidate(record, draftVersion, { cwd, npm, execute, base: target.base });
    await commitReviewedRelease(candidate, { cwd, npm, execute });
    await publishCandidate(candidate.tag, target, execute);
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    release().catch(
        (error) => {
            console.error(error.message);
            process.exitCode = 1;
        }
    );


function parseReleaseArguments(args) {
    const { positionals, values } = parseArgs(
        {
            args,
            allowPositionals: true,
            options: { "previous-tag": { type: "string" }, compare: { type: "string" }, manual: { type: "boolean" }, resume: { type: "boolean" } }
        }
    );

    const [mode, requestedVersion] = positionals;

    assert(
        positionals.length <= 2 && ["stable", "preview"].includes(mode),
        "Use npm run release or npm run release:preview with an optional base version."
    );

    assert(!values.compare || (!values.manual && !values["previous-tag"]), "Comparison mode cannot use --manual or --previous-tag.");
    assert(!values.resume || !requestedVersion && Object.keys(values).length === 1, "Use --resume alone on the reviewed release commit.");

    return { mode, requestedVersion, values };
}


async function readNextReleaseVersion(cwd, mode, requestedVersion, execute) {
    const { version: currentVersion } = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));

    const lineBreakPattern = /\r?\n/;

    const tags = (await execute("git", ["tag", "--list", "v*"], { stdio: "pipe" }))
        .trim()
        .split(lineBreakPattern)
        .filter(Boolean)
        .map((tag) => tag.slice(1));

    return nextReleaseVersion(currentVersion, mode === "preview", requestedVersion, tags);
}


async function verifyReleaseCandidate(record, draftVersion, { cwd, npm, execute, base }) {
    const version = classifiedReleaseVersion(record);

    const tag = `v${version}`;

    assert.equal(record.version, draftVersion, "Release notes version does not match the intended release.");

    validateReleaseRecord(record, version, "HEAD", cwd);

    const source = (await execute("git", ["rev-parse", "HEAD"], { stdio: "pipe" })).trim();

    const env = { ...process.env, BASE_SHA: base, HEAD_SHA: "" };
    await runReleaseStep("Running core verification", () => npm(["run", "verify:core"], { cwd, env }));

    await runReleaseStep("Running browser verification", () => npm(["run", "verify:browser"], { cwd }));

    assert.equal(
        (await execute("git", ["rev-parse", "HEAD"], { stdio: "pipe" })).trim(),
        source,
        "Source changed during verification. Rerun release."
    );

    assertReleaseWorktree(draftVersion, cwd);

    const notesPath = `release-notes/${draftVersion}.json`;

    assert.deepEqual(JSON.parse(readFileSync(join(cwd, notesPath), "utf8")), record, "Notes changed during verification. Review them again.");

    return { version, tag, notesPath };
}


async function commitReviewedRelease({ version, tag, notesPath }, { cwd, npm, execute }) {
    await assertReleaseTagAvailable(tag, execute);

    await npm(["pkg", "set", `version=${version}`], { cwd });

    await npm(["pkg", "set", `version=${version}`, "--workspace", "@skladno/electron"], { cwd });

    await runReleaseStep("Updating the package lockfile", () => npm(["install", "--package-lock-only", "--ignore-scripts"], { cwd }));

    await execute("node", ["scripts/release/check-electron-release-tag.mjs", tag]);

    await execute("git", ["add", notesPath, "package.json", "package-lock.json", "packages/electron/package.json"]);

    await runReleaseStep("Committing reviewed release", () => execute("git", ["commit", "-m", `Release ${tag}`]));
    await execute("git", ["update-ref", "refs/warplyn/release-candidate", "HEAD"]);
}


async function releaseTarget(execute) {
    const git = async (...args) => (await execute("git", args, { stdio: "pipe" })).trim();
    const branch = await git("rev-parse", "--abbrev-ref", "HEAD");
    assert(branch !== "HEAD", "Release requires a checked-out branch. Switch to main and rerun release.");
    assert.equal(branch, "main", "Release CI runs on main. Switch to main before releasing.");
    const base = await git("rev-parse", "--verify", "refs/remotes/origin/main");
    await git("merge-base", "--is-ancestor", base, "HEAD");
    const repository = githubRepository(await git("remote", "get-url", "origin"));
    assert.equal(githubRepository(await git("remote", "get-url", "--push", "origin")), repository);

    return { base, repository };
}


async function resumeRelease(mode, cwd, execute) {
    const target = await releaseTarget(execute);
    const { version } = JSON.parse(readFileSync(join(cwd, "package.json"), "utf8"));
    assert.equal(PREVIEW_VERSION.test(version), mode === "preview", "Resume with the matching release channel.");
    const record = readTaggedNotes(version, "HEAD", cwd);
    validateReleaseRecord(record, version, "HEAD", cwd);
    const tag = `v${version}`;
    await assertReleaseTagAvailable(tag, execute);
    await execute("node", ["scripts/release/check-electron-release-tag.mjs", tag]);
    await publishCandidate(tag, target, execute);
}


async function publishCandidate(tag, { base, repository }, execute) {
    const git = async (...args) => (await execute("git", args, { stdio: "pipe" })).trim();
    const sha = await git("rev-parse", "HEAD");
    const candidate = await git("rev-parse", "--verify", "refs/warplyn/release-candidate");
    assert.equal(sha, candidate, "Resume on the release commit prepared by this checkout.");
    assert.equal(await git("log", "-1", "--format=%s"), `Release ${tag}`, "Expected the reviewed release commit.");
    assert.equal(await git("status", "--porcelain"), "", "Release requires a clean checkout.");
    await git("merge-base", "--is-ancestor", base, sha);
    try {
        const lease = `--force-with-lease=refs/heads/main:${base}`;
        await runReleaseStep("Pushing release commit", () => git("push", "--no-follow-tags", lease, "origin", `${sha}:refs/heads/main`));
        await runReleaseStep("Waiting for Quality and Site", () => requireReleaseCI(sha, repository, execute));
        assert.equal(await git("rev-parse", "HEAD"), sha, "Local release commit changed.");
        assert.equal((await git("ls-remote", "origin", "refs/heads/main")).split("\t")[0], sha, "Remote main changed.");
        await runReleaseStep("Pushing verified release tag", () => git("push", "--no-follow-tags", "origin", `${sha}:refs/tags/${tag}`));
    } catch (error) {
        throw new Error(`${error.message} After resolving the failure, use --resume on the same release commit.`, { cause: error });
    }

    await git("tag", tag, sha);
    await git("update-ref", "-d", "refs/warplyn/release-candidate", sha);
}
