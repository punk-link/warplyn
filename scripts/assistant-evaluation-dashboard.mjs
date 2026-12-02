import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { evaluationFingerprint, evaluationGit } from "./assistant-evaluation-evidence.mjs";
import { compatibleEvaluationBaseline, selectEvaluationBaseline } from "./assistant-evaluation-baseline.mjs";

const styles = readFileSync(new URL("../packages/web/src/design-tokens.css", import.meta.url), "utf8") +
    readFileSync(new URL("./assistant-evaluation-dashboard.css", import.meta.url), "utf8");


function escape(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}


function verdict(result) {
    if (result.status === "skipped")
        return "skipped";

    return result.checks.length && result.checks.every((check) => check.pass) ? "pass" : "fail";
}


function artifactText(artifact) {
    try {
        const metadata = JSON.parse(artifact.content);
        return typeof metadata.proposal === "string" ? metadata.proposal : artifact.content;
    } catch {
        return artifact.content;
    }
}


export function renderEvaluationDashboard(report, { stale = true, baseline, baselineMessage, release, targeted = false, hasRetest = false } = {}) {
    const compatible = compatibleEvaluationBaseline(report, baseline);
    const groups = ["selection", "recovery", "scope", "formatting", "workflow"];
    const rows = groups.map((category) => {
        const samples = report.results.filter((result) => result.category === category);
        return `<tr><td>${category}</td><td>${samples.filter((sample) => verdict(sample) === "pass").length}</td>` +
            `<td>${samples.filter((sample) => verdict(sample) === "fail").length}</td><td>${samples.length}</td></tr>`;
    }).join("");
    const cases = report.results.map((result, index) => {
        const previous = compatible ? baseline.results.filter((sample) => sample.id === result.id) : [];
        const comparison = previous.length ? `Baseline: ${previous.map(verdict).join(", ")}; candidate: ${verdict(result)}` : "No compatible baseline sample";
        return renderScenario(result, index, comparison);
    }).join("");
    const passed = report.results.filter((result) => verdict(result) === "pass").length;
    const failed = report.results.filter((result) => verdict(result) === "fail").length;
    const skipped = report.results.length - passed - failed;
    const selected = report.config.scenarios ?? [...new Set(report.results.map((result) => result.id))];
    return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; base-uri 'none'">
<title>Warplyn Assistant evaluation</title><style>${styles}</style><body><main>
<header class="masthead"><div><div class="eyebrow">Warplyn / Quality workspace</div><h1>Assistant evaluation</h1>
<p class="eyebrow">${targeted ? "Targeted retest" : "Full-suite report"}</p>
<p class="muted">This report covers ${selected.length} selected ${selected.length === 1 ? "scenario" : "scenarios"},
with ${report.results.length} evaluation samples.</p>
<p class="muted">${selected.length === 1 ? `Scenario: ${escape(selected[0])}. ` : ""}Offline automated test counts are separate.</p></div>
<a class="viewer-link" href="${targeted ? "promptfoo-targeted.html" : "promptfoo.html"}">Promptfoo results table ↗</a></header>
${hasRetest ? "<p><a href=\"dashboard-targeted.html\">View the latest targeted retest separately</a>. Its results do not replace this full run.</p>" : ""}
<p class="notice ${stale ? "stale" : ""}">${stale ? "STALE evidence. Rerun before release."
    : "Source and configuration match the current tree."}</p>
<section class="metrics" aria-label="Run summary">
${metric("Samples passed", passed, `of ${report.results.length} independent samples`, "pass")}
${metric("Failed samples", failed, "samples needing review", "fail")}
${metric("Skipped samples", skipped, "not counted as passes")}
${metric("Estimated spend", money(report.usage.estimatedDollars), "Provider invoice is authoritative")}</section>
<div class="overview"><section class="panel"><h2>Coverage by category</h2>
<table><thead><tr><th>Category</th><th>Passed</th><th>Failed</th><th>Samples</th></tr></thead><tbody>${rows}</tbody></table>
<p class="muted">Sample results, not a general accuracy score.</p></section>
<section class="panel run-info"><h2>Run details</h2>
<p><strong>${escape(report.config.provider)} / ${escape(report.config.model)}</strong><br>
<span class="muted">Model alias behavior may change after this run.</span></p>
<p>Source: <code>${escape(report.source)}</code><br>Run: ${escape(report.createdAt)}</p>
<p>Allowance: ${money(report.allowanceDollars)}. Remaining estimate: ${money(report.allowanceDollars === undefined ? undefined
    : Math.max(0, report.allowanceDollars - report.usage.estimatedDollars - report.usage.reservedDollars))}.</p>
<p>Tokens: ${escape(report.usage.inputTokens)} input, ${escape(report.usage.outputTokens)} output. Calls: ${escape(report.usage.calls)}.</p>
<p>Unknown-usage calls: ${escape(report.usage.unknownCalls)}. Reserved: ${money(report.usage.reservedDollars)}.</p>
<div class="baseline">${escape(baselineMessage ?? baselineDescription(baseline, compatible))}</div></section></div>
<section class="panel release"><h2>Release evidence</h2><p class="muted">Core, browser and desktop gates remain separate.</p>
<pre>${escape(release ? JSON.stringify(release, null, 2)
    : "No release-impact report available. Core, browser and desktop gates are not established by this report.")}</pre></section>
<div class="section-heading"><h2>Scenarios <span class="muted">/ ${report.results.length} samples</span></h2>
<label class="filter"><input type="checkbox" id="failures">Show failures and skipped cases only</label></div>${cases}
<footer>Read-only local report. No model calls, scripts, uploads or rerun actions. Human prose-quality and visual reviews remain separate.</footer>
</main></body></html>`;
}


function money(value) {
    return Number.isFinite(value) ? `$${value.toFixed(4)}` : "Unknown";
}


function metric(label, value, note, status = "") {
    return `<div class="metric ${status}"><span>${label}</span><strong>${escape(value)}</strong><small>${escape(note)}</small></div>`;
}


function renderScenario(result, index, comparison) {
    const status = verdict(result);
    return `<details data-status="${status}"><summary><span class="case-title">${escape(result.id)} / sample ${index + 1}: ${status}</span>` +
        `<span class="badge ${status}">${status}</span></summary><div class="case-body">` +
        `<p class="case-meta">${escape(result.mode)}; ${escape(result.latencyMs ?? "unknown")} ms. ${escape(comparison)}</p>` +
        `<ul class="checks">${result.checks.map((check) => `<li class="${check.pass ? "" : "failed"}">` +
            `${check.pass ? "PASS" : "FAIL"}: ${escape(check.name)}</li>`).join("")}</ul>` +
        (result.text ? `<section class="reply"><h3>Assistant response</h3><pre class="prose">${escape(result.text)}</pre></section>` : "") +
        "<div class=\"comparison\"><section><h3>Generation source</h3>" +
        `<pre class="prose">${escape(result.generation?.source ?? "No generation")}</pre></section>` +
        `<section><h3>Generated artifacts for review</h3>${(result.artifacts ?? []).map((artifact) =>
            `<p class="muted">${escape(artifact.kind)}</p><pre class="prose">${escape(artifactText(artifact))}</pre>`).join("") ||
            "<p class=\"muted\">No generated artifacts</p>"}</section></div>` +
        `<div class="technical"><section><h3>Tool activity</h3><pre>${escape(JSON.stringify(result.calls, null, 2))}</pre></section>` +
        `<section><h3>Usage</h3><pre>${escape(JSON.stringify(result.usage ?? { usage: "not available" }, null, 2))}</pre></section></div></div></details>`;
}


function baselineDescription(baseline, compatible) {
    if (!baseline)
        return "No baseline selected.";

    if (!compatible)
        return "Baseline configuration or rubric differs; comparison disabled.";

    return `Baseline ${baseline.source}, run ${baseline.createdAt}. Configuration and rubric match. All repeats remain visible below.`;
}


export function createEvaluationDashboard(args = process.argv.slice(2), cwd = process.cwd(), print = console.log) {
    const { values } = parseArgs({ args, options: {
        report: { type: "string" }, baseline: { type: "string" }, targeted: { type: "boolean" },
    } });
    const defaultReport = values.targeted ? ".assistant-evaluations/latest-targeted.json" : ".assistant-evaluations/latest.json";
    const reportPath = resolve(cwd, values.report ?? defaultReport);
    if (!values.report && !values.targeted && !existsSync(reportPath) && existsSync(resolve(cwd, ".assistant-evaluations/latest-targeted.json"))) {
        print("No full-suite run is available yet. Showing the targeted retest separately.");
        return createEvaluationDashboard(["--targeted"], cwd, print);
    }

    const report = JSON.parse(readFileSync(reportPath, "utf8"));
    const selection = selectEvaluationBaseline(report, { cwd, baselinePath: values.baseline });
    const releasePath = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "release-assistant-evaluation.json"));
    const release = existsSync(releasePath) ? JSON.parse(readFileSync(releasePath, "utf8")) : undefined;
    const stale = report.source !== evaluationGit(cwd, "rev-parse", "HEAD") ||
        report.fingerprint !== evaluationFingerprint(cwd, report.config);
    const hasRetest = !values.targeted && existsSync(resolve(cwd, ".assistant-evaluations/latest-targeted.json"));
    if (hasRetest)
        createEvaluationDashboard(["--targeted"], cwd, () => undefined);

    const path = resolve(cwd, values.targeted ? ".assistant-evaluations/dashboard-targeted.html" : ".assistant-evaluations/dashboard.html");
    writeFileSync(path, renderEvaluationDashboard(report, { stale, baseline: selection.baseline,
        baselineMessage: selection.message, release, targeted: values.targeted, hasRetest }));
    print(`Dashboard generated: ${values.targeted ? "targeted retest" : "full suite"}.`);
    print(selection.message);
    print(`Open ${path}`);
    return path;
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    createEvaluationDashboard();
