import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { evaluationGit, evaluationSourceClean } from "./assistant-evaluation-evidence.mjs";
import { readReleaseEvaluation, reviewAssistantEvaluation } from "./assistant-evaluation-release.mjs";
import { retainEvaluationCoverage } from "./release-evaluation-coverage.mjs";


const runFile = promisify(execFile);


async function runEvaluation(args, cwd) {
    assert(process.env.npm_execpath, "Start release preparation through npm.");
    if (args[0] === "assistant:eval")
        assert(process.env.WARPLYN_EVAL_API_KEY?.trim(), "Set WARPLYN_EVAL_API_KEY to refresh live Assistant evaluation evidence.");

    try {
        await runFile(process.execPath, [process.env.npm_execpath, "run", ...args], { cwd, maxBuffer: 16_000_000 });
    } catch {
        const live = args[0] === "assistant:eval";
        const path = live ? "latest.json" : "latest-offline.json";
        throw new Error(`Assistant evaluation failed. Inspect .assistant-evaluations/${path} before retrying.`);
    }
}


function offlineStates(context) {
    return Object.values(context.suiteEvidence.required).map((suite) => suite.offline);
}


function requireCleanSource(record, cwd) {
    assert(
        evaluationGit(cwd, "rev-parse", "HEAD") === record.sourceCommit && evaluationSourceClean(cwd),
        "Evaluation inputs changed. Commit the intended changes and restart release preparation."
    );
}


export async function refreshReleaseEvidence(record, options, services) {
    const { cwd, print, budget } = options;
    const { inspect, run, checkSource, compare } = services;
    let current = inspect(record, cwd);
    if (current.impact.uncertain || !current.impact.suites.length)
        return;

    if (offlineStates(current).includes("missing or stale offline evidence")) {
        checkSource(record, cwd);
        print("Refreshing offline Assistant evaluation.");
        await run(["assistant:eval:offline"], cwd);
        checkSource(record, cwd);
        current = inspect(record, cwd);
    }

    assert(offlineStates(current).every((state) => state === "ready"), "Offline evaluation failed or is incomplete. Inspect latest-offline.json.");
    if (!current.impact.live)
        return;

    if (current.readiness === "missing or stale evidence" && budget > 0) {
        checkSource(record, cwd);
        compare(current.evidence, cwd);
        print(`Running live Assistant evaluation once with a $${budget} budget.`);
        await run(["assistant:eval", "--", "--live", "--config", "assistant-evaluation.example.json", "--budget", String(budget)], cwd);
        checkSource(record, cwd);
        current = inspect(record, cwd);
    }

    if (current.readiness === "ready")
        compare(current.evidence, cwd);
}


export async function prepareReleaseEvaluation(record, options) {
    if (!options.manual && !process.env.CI) {
        const budget = Number(process.env.WARPLYN_RELEASE_EVAL_BUDGET ?? "0.50");
        assert(Number.isFinite(budget) && budget >= 0, "WARPLYN_RELEASE_EVAL_BUDGET must be a nonnegative USD amount.");
        const services = {
            inspect: readReleaseEvaluation,
            run: runEvaluation,
            checkSource: requireCleanSource,
            compare: retainEvaluationCoverage
        };
        await refreshReleaseEvidence(record, { ...options, budget }, services);
    }

    return reviewAssistantEvaluation(record, options);
}
