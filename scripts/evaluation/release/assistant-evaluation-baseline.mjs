import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { classifiedReleaseVersion, readTaggedNotes } from "../../release/notes/release-notes-record.mjs";
import { compareVersions, git, isAncestor, resolveCommit, versionParts } from "../../release/notes/evidence/release-notes-range.mjs";

const lineBreakPattern = /\r?\n/u;
const sourcePattern = /^[a-f0-9]{40}$/u;


export function compatibleEvaluationBaseline(report, baseline) {
    return Boolean(baseline && report.rubric && baseline.rubric === report.rubric && isDeepStrictEqual(baseline.config, report.config));
}


export function selectEvaluationBaseline(report, { cwd = process.cwd(), baselinePath } = {}) {
    if (baselinePath) {
        const baseline = JSON.parse(readFileSync(resolve(cwd, baselinePath), "utf8"));
        const comparison = compatibleEvaluationBaseline(report, baseline)
            ? "Configuration and rubric match." : "Configuration or rubric differs; comparison disabled.";
        return { baseline, message: `Explicit baseline: ${baseline.source}, run ${baseline.createdAt}. ${comparison}` };
    }

    let release;
    try {
        release = previousLocalRelease(report, cwd);
    } catch {
        return { message: "Could not resolve a previous release from local Git history. Fetch release tags or use --baseline <report.json>." };
    }

    if (!release)
        return { message: "No previous eligible release tag with reviewed Warplyn notes is available locally. Use --baseline to choose a report." };

    const archives = readReleaseArchives(join(cwd, ".assistant-evaluations"), release);
    const baseline = archives.filter((archive) => compatibleEvaluationBaseline(report, archive))
        .sort((left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt))[0];
    if (!baseline)
        return {
            message: `Previous release ${release.tag}: no compatible clean-source evaluation archive is available. ` +
            "No comparison was made. Use --baseline <report.json> to choose one explicitly; no paid evaluation runs automatically."
        };

    return {
        baseline,
        message: `Baseline release ${release.tag}, source ${baseline.source}, run ${baseline.createdAt}. ` +
        "Configuration and rubric match. All repeats remain visible below."
    };
}


function previousLocalRelease(report, cwd) {
    if (!sourcePattern.test(report.source))
        throw new Error("Evaluation source is unavailable.");

    const { version } = JSON.parse(git(["show", `${report.source}:package.json`], cwd));
    versionParts(version);
    const tags = git(["tag", "--merged", report.source, "--list", "v*"], cwd).split(lineBreakPattern)
        .filter((tag) => supportedVersion(tag))
        .filter((tag) => version.includes("-preview.") || !tag.includes("-preview."))
        .filter((tag) => compareVersions(tag, version) <= 0)
        .sort((left, right) => compareVersions(right, left));
    for (const tag of tags) {
        const release = readLocalRelease(tag, report, cwd);
        if (release)
            return release;
    }

    return undefined;
}


function supportedVersion(tag) {
    try {
        versionParts(tag);
        return true;
    } catch {
        return false;
    }
}


function readLocalRelease(tag, report, cwd) {
    try {
        const commit = resolveCommit(`refs/tags/${tag}`, cwd);
        const record = readTaggedNotes(tag.slice(1), `refs/tags/${tag}`, cwd);
        if (record.reviewed !== true || classifiedReleaseVersion(record) !== tag.slice(1) || !sourcePattern.test(record.sourceCommit))
            return undefined;

        const sameSource = commit === report.source || record.sourceCommit === report.source;
        if ((sameSource && report.cleanSource !== false) || !isAncestor(record.sourceCommit, commit, cwd))
            return undefined;

        return { tag, commit, source: record.sourceCommit };
    } catch {
        return undefined;
    }
}


function readReleaseArchives(directory, release) {
    if (!existsSync(directory))
        return [];

    return readdirSync(directory, { withFileTypes: true }).filter(
        (entry) => entry.isFile() && entry.name.endsWith(".json") &&
        entry.name !== "latest.json"
    ).flatMap(
        (entry) => {
            try {
                const archive = JSON.parse(readFileSync(join(directory, entry.name), "utf8"));
                const sourceMatches = archive.source === release.source || archive.source === release.commit;
                if (!sourceMatches || archive.cleanSource !== true || typeof archive.createdAt !== "string" ||
                !Number.isFinite(Date.parse(archive.createdAt)) || !validResults(archive.results))
                    return [];

                return [archive];
            } catch {
                return [];
            }
        }
    );
}


function validResults(results) {
    return Array.isArray(results) && results.length > 0 && results.every(
        (result) => result && typeof result.id === "string" &&
        ["completed", "failed", "skipped"].includes(result.status) &&
        Array.isArray(result.checks) && result.checks.every((check) => check && typeof check.pass === "boolean")
    );
}
