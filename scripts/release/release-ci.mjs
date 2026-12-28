import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { pathToFileURL } from "node:url";


const workflows = [
    { file: "quality.yml", jobs: ["core", "browser", "verify"] },
    { file: "site.yml", jobs: ["build"] }
];
const commitPattern = /^[a-f0-9]{40}$/u;
const remotePattern = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/iu;


export function githubRepository(remote) {
    const match = remotePattern.exec(remote.trim());
    assert(match, "Release requires a GitHub origin with a matching push URL.");
    return match[1];
}


async function workflowPassed(workflow, sha, api) {
    const query = `branch=main&event=push&head_sha=${sha}&per_page=1`;
    const { workflow_runs: runs } = await api(`workflows/${workflow.file}/runs?${query}`);
    const [run] = runs;
    if (!run)
        return false;

    assert(run.head_sha === sha && run.head_branch === "main" && run.event === "push", "Unexpected release CI revision or event.");
    if (run.status !== "completed")
        return false;

    assert(run.conclusion === "success", `${workflow.file} ended with ${run.conclusion}. ${run.html_url ?? ""}`);
    const { jobs } = await api(`runs/${run.id}/jobs?filter=latest&per_page=100`);
    for (const name of workflow.jobs) {
        const matches = jobs.filter((job) => job.name === name);
        assert(matches.length === 1 && matches[0].conclusion === "success", `Required job ${name} did not pass. ${run.html_url}`);
    }

    return true;
}


export async function requireReleaseCI(sha, repository, execute, { timeout = 30 * 60_000, sleep = delay } = {}) {
    assert.match(sha, commitPattern);
    const api = async (path) => JSON.parse(
        await execute("gh", ["api", `repos/${repository}/actions/${path}`], { stdio: "pipe", timeout: 30_000 })
    );
    const deadline = Date.now() + timeout;
    for (;;) {
        const results = await Promise.all(workflows.map((workflow) => workflowPassed(workflow, sha, api)));
        if (results.every(Boolean))
            return;

        assert(Date.now() < deadline, `Missing or pending Quality or Site checks for ${sha}.`);
        await sleep(15_000);
    }
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    const execute = (command, args, options) => execFileSync(command, args, { ...options, encoding: "utf8" });
    const sha = execute("git", ["rev-parse", "--verify", "--end-of-options", `refs/tags/${process.env.RELEASE_TAG}^{commit}`]).trim();
    await requireReleaseCI(sha, process.env.GITHUB_REPOSITORY, execute, { timeout: 0 });
}
