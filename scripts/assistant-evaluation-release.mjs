import assert from "node:assert/strict";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { changedAiDependencies, classifyAssistantImpact } from "./assistant-evaluation-impact.mjs";
import { evaluationGit, evidenceReadiness } from "./assistant-evaluation-evidence.mjs";
import { execFileSync } from "node:child_process";
import { isPresentationOnlySettingsChange } from "./assistant-evaluation-presentation-impact.mjs";
import { matchEvaluationEvidenceSource } from "./assistant-evaluation-source-provenance.mjs";


function collectImpact(record, cwd) {
    try {
        const paths = evaluationGit(cwd, "diff", "--name-only", "--no-renames", "-z", record.previousCommit, record.sourceCommit)
            .split(String.fromCharCode(0)).filter(Boolean);
        const lock = (commit) => JSON.parse(evaluationGit(cwd, "show", `${commit}:package-lock.json`));
        const presentationOnly = paths.filter((path) => isPresentationOnlySettingsChange(path, {
            before: () => evaluationGit(cwd, "show", `${record.previousCommit}:${path}`),
            after: () => evaluationGit(cwd, "show", `${record.sourceCommit}:${path}`),
        }));
        return classifyAssistantImpact(paths, changedAiDependencies(lock(record.previousCommit), lock(record.sourceCommit)), true, presentationOnly);
    } catch {
        return classifyAssistantImpact([], [], false);
    }
}


function collectProductImpact(impact, cwd) {
    if (!existsSync(join(cwd, "scripts/product-model.mjs")))
        return { unavailable: "Product impact command is unavailable in this checkout." };

    try {
        return JSON.parse(execFileSync(process.execPath, ["scripts/product-model.mjs", "impact", "--full",
            ...impact.matches.map((match) => match.path)], { cwd, encoding: "utf8", maxBuffer: 4_000_000 }));
    } catch {
        return { unavailable: "Product impact could not be collected. Review matched owners manually." };
    }
}


function matchedEvidenceReadiness(evidence, sourceMatch, scenarios) {
    if (sourceMatch.kind === "stale")
        return "missing or stale evidence";

    return evidenceReadiness(evidence, sourceMatch.identity, scenarios);
}


export function reviewAssistantEvaluation(record, { cwd = process.cwd(), manual = false, print = console.log } = {}) {
    const impact = collectImpact(record, cwd);
    const evidencePath = join(cwd, ".assistant-evaluations", "latest.json");
    let evidence;
    try {
        evidence = JSON.parse(readFileSync(evidencePath, "utf8"));
    } catch {
        evidence = undefined;
    }

    const sourceMatch = matchEvaluationEvidenceSource(evidence, record.sourceCommit, cwd);
    const readiness = impact.live ? matchedEvidenceReadiness(evidence, sourceMatch, impact.scenarios) : "no live scenarios selected";
    const overridePath = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "assistant-evaluation-override.json"));
    const override = existsSync(overridePath) ? JSON.parse(readFileSync(overridePath, "utf8")) : undefined;
    const acceptedOverride = manual && override?.source === record.sourceCommit &&
        override?.previousCommit === record.previousCommit && typeof override?.reason === "string" && override.reason.trim().length >= 10;
    const report = { source: record.sourceCommit, previousCommit: record.previousCommit, impact, readiness,
        productImpact: collectProductImpact(impact, cwd),
        evidence: evidence ? { source: evidence.source, sourceMatch: sourceMatch.kind,
            createdAt: evidence.createdAt, config: evidence.config, usage: evidence.usage } : null,
        override: acceptedOverride ? override.reason : null,
        command: "npm run assistant:eval -- --live --config <local-config.json> --budget <USD>",
        note: "Detection makes no provider calls. Core, browser, desktop, and manual quality checks remain separate." };
    const path = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "release-assistant-evaluation.json"));
    writeFileSync(path, `${JSON.stringify(report, null, 2)}\n`);
    print(`Assistant evaluation: ${readiness}. Impact: ${impact.matches.map((match) => `${match.category}: ${match.path}`).join(", ") || "none"}.`);
    print(`Saved ${path}. ${report.command}`);
    assert(acceptedOverride || !impact.uncertain && (!impact.live || readiness === "ready"),
        "Assistant evidence needs review. Run the selected evaluations, or record a source-bound reason in the Git metadata " +
        "assistant-evaluation-override.json and use the explicit --manual release flow.");
    return report;
}
