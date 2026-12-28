import assert from "node:assert/strict";
import test from "node:test";
import { githubRepository, requireReleaseCI } from "./release-ci.mjs";


const sha = "a".repeat(40);
const repository = "example/project";
const run = { head_sha: sha, head_branch: "main", event: "push", status: "completed", conclusion: "success" };
const jobs = ["core", "browser", "verify", "build"].map((name) => ({ name, conclusion: "success" }));


function github(quality, results = jobs) {
    return (command, [method, path]) => {
        assert.equal(command, "gh");
        assert.equal(method, "api");
        assert(path.startsWith(`repos/${repository}/actions/`));
        if (path.includes("/jobs?"))
            return JSON.stringify({ jobs: results });

        assert(path.includes(`branch=main&event=push&head_sha=${sha}`));
        const runs = path.includes("quality.yml") ? quality() : [{ ...run, id: 2 }];

        return JSON.stringify({ workflow_runs: runs });
    };
}


test(
    "waits for the pushed revision to appear and finish",
    async () => {
        const states = [[], [{ ...run, status: "in_progress" }], [{ ...run, id: 1 }]];
        const execute = github(() => states.shift());
        await requireReleaseCI(sha, repository, execute, { sleep: async () => undefined });
        assert.equal(states.length, 0);
        assert.equal(githubRepository("git@github.com:example/project.git"), repository);
    }
);


test(
    "missing, cancelled, mismatched and skipped checks cannot authorize tagging",
    async () => {
        const verify = (execute) => requireReleaseCI(sha, repository, execute, { timeout: 0 });
        await assert.rejects(verify(github(() => [])));
        for (const change of [{ conclusion: "cancelled" }, { head_sha: "b".repeat(40) }, { event: "pull_request" }, { head_branch: "other" }])
            await assert.rejects(verify(github(() => [{ ...run, ...change }])));

        for (const { name } of jobs) {
            const others = jobs.filter((job) => job.name !== name);
            await assert.rejects(verify(github(() => [run], others)));
            await assert.rejects(verify(github(() => [run], [...others, { name, conclusion: "skipped" }])));
        }
    }
);
