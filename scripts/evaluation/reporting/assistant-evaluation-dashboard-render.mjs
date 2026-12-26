import { readFileSync } from "node:fs";
import { compatibleEvaluationBaseline } from "../release/assistant-evaluation-baseline.mjs";

const styles = readFileSync(new URL("../../../packages/web/src/design-tokens.css", import.meta.url), "utf8") +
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


function dimensionTotals(results, dimension) {
    const checks = results.flatMap((result) => result.checks.filter((check) => check.dimension === dimension));
    const passed = checks.filter((check) => check.pass).length;
    return { passed, total: checks.length };
}


function routeRepeatability(results) {
    const groups = Map.groupBy(results, (result) => result.id);
    const repeated = [...groups.values()].filter((samples) => samples.length > 1);
    const stable = repeated.filter((samples) => new Set(samples.map(routeSignature)).size === 1).length;

    return { stable, total: repeated.length };
}


function routeSignature(result) {
    return JSON.stringify(
        {
            calls: result.routing?.calls ?? result.calls ?? [],
            discoveries: result.routing?.discoveries ?? result.discovered ?? [],
            context: result.context ? {
                initialArticleTextIncluded: result.context.initialArticleTextIncluded,
                articleReadAttempts: result.context.articleReadAttempts,
                selectionReads: result.context.selectionReads,
                generation: result.context.generation && { selection: result.context.generation.selection, source: result.context.generation.source },
            } : null,
        }
    );
}


function dimensionLabel(results, dimension) {
    const totals = dimensionTotals(results, dimension);
    return totals.total ? `${totals.passed}/${totals.total}` : "Not measured";
}


export function renderEvaluationDashboard(report, options = {}) {
    const {
        stale = true,
        baseline,
        baselineMessage,
        release,
        targeted = false,
        offline = false,
        hasRetest = false,
    } = options;
    const compatible = compatibleEvaluationBaseline(report, baseline);
    return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'none'; base-uri 'none'">
<title>Warplyn Assistant evaluation</title><style>${styles}</style><body><main>
` + renderDashboardHeader(report, { offline, targeted, hasRetest, stale }) +
        renderRunMetrics(report, offline) +
        renderDashboardOverview(report, { baseline, baselineMessage, compatible }) +
        renderReleaseEvidence(release) +
        renderDashboardResults(report, baseline, compatible) +
        `<footer>Read-only local report. No model calls, scripts, uploads or rerun actions. Human prose-quality and visual reviews remain separate.</footer>
</main></body></html>`;
}


function renderDashboardHeader(report, { offline, targeted, hasRetest, stale }) {
    const selected = report.config.scenarios ?? [...new Set(report.results.map((result) => result.id))];
    const { viewer, label } = dashboardMode(offline, targeted);
    return `<header class="masthead"><div><div class="eyebrow">Warplyn / Quality workspace</div><h1>Assistant evaluation</h1>
<p class="eyebrow">${label}</p>
<p class="muted">This report covers ${selected.length} selected ${selected.length === 1 ? "scenario" : "scenarios"},
with ${report.results.length} evaluation samples. Dataset ${escape(report.datasetVersion ?? "unknown")}.</p>
<p class="muted">${selected.length === 1 ? `Scenario: ${escape(selected[0])}. ` : ""}Offline automated test counts are separate.</p></div>
<a class="viewer-link" href="${viewer}">Promptfoo results table ↗</a></header>
${hasRetest ? "<p><a href=\"dashboard-targeted.html\">View the latest targeted retest separately</a>. Its results do not replace this full run.</p>" : ""}
<p class="notice ${stale ? "stale" : ""}">${stale ? "STALE evidence. Rerun before release."
    : "Source and configuration match the current tree."}</p>
`;
}


function dashboardMode(offline, targeted) {
    if (offline)
        return { viewer: "promptfoo-offline.html", label: "Offline deterministic baseline" };

    if (targeted)
        return { viewer: "promptfoo-targeted.html", label: "Targeted retest" };

    return { viewer: "promptfoo.html", label: "Full-suite report" };
}


function renderRunMetrics(report, offline) {
    const passed = report.results.filter((result) => verdict(result) === "pass").length;
    const failed = report.results.filter((result) => verdict(result) === "fail").length;
    const skipped = report.results.length - passed - failed;
    const writingResults = report.editorialResults ?? [];
    const integratedResults = report.integratedResults ?? [];
    const repeatability = routeRepeatability(report.results);
    const humanReviewStatus = offline ? "Not reviewed" : "Awaiting Author review";
    const spend = money(report.usage.estimatedDollars);

    return `<section class="metrics" aria-label="Run summary">
${metric("Samples passed", passed, `of ${report.results.length} independent samples`, "pass")}
${metric("Failed samples", failed, "samples needing review", "fail")}
${metric("Skipped samples", skipped, "not counted as passes")}
${metric("Estimated spend", spend, offline ? "No provider calls in this fixture run" : "Provider invoice is authoritative")}</section>
<section class="metrics" aria-label="Independent quality measures">
${metric("Routing checks", dimensionLabel(report.results, "routing"), "expected capability, discovery, and handoff checks")}
${metric("Route repeatability", repeatability.total ? `${repeatability.stable}/${repeatability.total}` : "Not measured", "same route on repeated runs")}
${metric("Writing checks", dimensionLabel(writingResults, "writing"), "direct Editorial objective checks")}
${metric("Integrated outcomes", sampleTotals(integratedResults), "Assistant to Editorial production path")}
${metric("Meaning and voice", humanReviewStatus, "separate human rubrics")}</section>
`;
}


function renderDashboardOverview(report, { baseline, baselineMessage, compatible }) {
    const groups = ["selection", "recovery", "scope", "formatting", "workflow"];
    const rows = groups.map(
        (category) => {
            const samples = report.results.filter((result) => result.category === category);
            return `<tr><td>${category}</td><td>${samples.filter((sample) => verdict(sample) === "pass").length}</td>` +
            `<td>${samples.filter((sample) => verdict(sample) === "fail").length}</td><td>${samples.length}</td></tr>`;
        }
    ).join("");
    return `<div class="overview"><section class="panel"><h2>Coverage by category</h2>
<table><thead><tr><th>Category</th><th>Passed</th><th>Failed</th><th>Samples</th></tr></thead><tbody>${rows}</tbody></table>
<p class="muted">Sample results, not a general accuracy score.</p></section>
<section class="panel run-info"><h2>Run details</h2>
<p><strong>${escape(report.config.provider)} / ${escape(report.config.model)}</strong><br>
<span class="muted">Model alias behavior may change after this run.</span></p>
<p>Source: <code>${escape(report.source)}</code><br>Run: ${escape(report.createdAt)}</p>
<p>Evaluation schema: ${escape(report.evaluationReportVersion ?? "unknown")}. Suite map: ${escape(report.suiteMapVersion ?? "unknown")}.</p>
<p>Packages: <code>${escape(JSON.stringify(report.packageVersions ?? {}))}</code></p>
<p>Allowance: ${money(report.allowanceDollars)}. Remaining estimate: ${remainingAllowance(report)}.</p>
<p>Tokens: ${measurement(report.usage.inputTokens)} input, ${measurement(report.usage.outputTokens)} output. Calls: ${measurement(report.usage.calls)}.</p>
<p>Unknown-usage calls: ${measurement(report.usage.unknownCalls)}. Reserved: ${money(report.usage.reservedDollars)}.</p>
<div class="baseline">${escape(baselineMessage ?? baselineDescription(baseline, compatible))}</div></section></div>
`;
}


function renderReleaseEvidence(release) {

    return `<section class="panel release"><h2>Release evidence</h2><p class="muted">Core, browser and desktop gates remain separate.</p>
<pre>${escape(
    release ? JSON.stringify(release, null, 2)
        : "No release-impact report available. Core, browser and desktop gates are not established by this report."
)}</pre></section>
`;
}


function renderDashboardResults(report, baseline, compatible) {
    const cases = report.results.map((result, index) => renderScenario(result, index, scenarioComparison(result, baseline, compatible))).join("");
    const writingResults = report.editorialResults ?? [];
    const integratedResults = report.integratedResults ?? [];

    return `<div class="section-heading"><h2>Scenarios <span class="muted">/ ${report.results.length} samples</span></h2>
<label class="filter"><input type="checkbox" id="failures">Show failures and skipped cases only</label></div>${cases}
${renderEvaluationSuite(
    "Direct Editorial writing",
    "Fixed synthetic Skill guidance; no Assistant agent calls. Checks cover source, numbers, links, Markdown, and selection scope.",
    writingResults,
)}
${renderEvaluationSuite(
    "Integrated Assistant and Editorial",
    "Production Assistant routing, Editorial execution, and isolated artifact completion.",
    integratedResults,
)}
${renderEvaluationSuite(
    "Simulated reliability",
    "Synthetic provider failures exercise the production retry owner with fake time. Attempt and backoff latency are simulated; no provider calls are made.",
    report.reliabilityResults ?? [],
)}
${renderHumanEditorialRubrics(report.editorialHumanRubrics)}
`;
}


function sampleTotals(results) {
    if (!results.length)
        return "Not measured";

    return `${results.filter((result) => verdict(result) === "pass").length}/${results.length}`;
}


function renderEvaluationSuite(title, description, results) {
    const entries = results.map(
        (result, index) => {
            const status = verdict(result);
            const sample = result.sample ?? index + 1;
            return `<details data-status="${status}"><summary><span class="case-title">${escape(result.id)} / sample ${sample}: ${status}</span>` +
            `<span class="badge ${status}">${status}</span></summary><div class="case-body">` +
            `<p class="case-meta">${escape(result.mode)}; ${escape(result.latencyMs ?? result.stageLatencyMs?.total ?? "unknown")} ms.</p>` +
            `<ul class="checks">${result.checks.map(
                (check) => `<li class="${check.pass ? "" : "failed"}">` +
                `${check.pass ? "PASS" : "FAIL"} (${escape(check.dimension ?? "general")}): ${escape(check.name)}</li>`
            ).join("")}</ul>` +
            (result.text ? `<section class="reply"><h3>Generated text</h3><pre class="prose">${escape(result.text)}</pre></section>` : "") +
            renderSuiteUsage(result) + renderSuiteAttempts(result) + renderStageDiagnostics(result) +
            "</div></details>";
        }
    ).join("");
    return `<section class="panel evaluation-suite"><h2>${escape(title)} <span class="muted">/ ${results.length} samples</span></h2>` +
        `<p class="muted">${escape(description)}</p>${entries || "<p class=\"muted\">No samples in this report.</p>"}</section>`;
}


function renderSuiteUsage(result) {
    const usage = JSON.stringify(result.usage ?? { tokens: "unknown", cost: "unknown" }, null, 2);
    return `<section class="technical"><h3>Usage</h3><pre>${escape(usage)}</pre></section>`;
}


function renderSuiteAttempts(result) {
    const attempts = result.attempts ?? { simulatedProviderAttempts: result.simulatedProviderAttempts ?? "unknown" };
    return `<section class="technical"><h3>Attempts</h3><pre>${escape(JSON.stringify(attempts, null, 2))}</pre></section>`;
}


function renderStageDiagnostics(result) {
    const stages = result.stageDiagnostics ?? result.stageLatencyMs ?? [];
    return `<section class="technical"><h3>Stage latency and outcomes</h3><pre>${escape(JSON.stringify(stages, null, 2))}</pre></section>`;
}


function renderHumanEditorialRubrics(rubrics) {
    if (!rubrics)
        return "";

    const rubric = (name, value) => `<section><h3>${escape(name)} / not reviewed</h3><ul>` +
        `${value.criteria.map((criterion) => `<li>${escape(criterion)}</li>`).join("")}</ul></section>`;
    return "<section class=\"panel\"><h2>Human Editorial rubrics</h2><p class=\"muted\">Objective fixture checks do not score meaning or voice.</p>" +
        `<div class="comparison">${rubric("Meaning", rubrics.meaning)}${rubric("Voice", rubrics.voice)}</div></section>`;
}


function remainingAllowance(report) {
    const { allowanceDollars } = report;
    if (!Number.isFinite(allowanceDollars))
        return "Unknown";

    return money(Math.max(0, allowanceDollars - (report.usage.estimatedDollars ?? 0) - (report.usage.reservedDollars ?? 0)));
}


function measurement(value) {
    return Number.isFinite(value) ? escape(value) : "Unknown";
}


function money(value) {
    return Number.isFinite(value) ? `$${value.toFixed(4)}` : "Unknown";
}


function metric(label, value, note, status = "") {
    return `<div class="metric ${status}"><span>${label}</span><strong>${escape(value)}</strong><small>${escape(note)}</small></div>`;
}


function scenarioComparison(result, baseline, compatible) {
    const previous = compatible ? baseline.results.filter((sample) => sample.id === result.id) : [];
    return previous.length ? `Baseline: ${previous.map(verdict).join(", ")}; candidate: ${verdict(result)}` : "No compatible baseline sample";
}


function renderScenario(result, index, comparison) {
    const status = verdict(result);
    const generation = result.context?.generation ?? result.generation;
    const calls = result.routing?.calls ?? result.calls ?? [];
    const instructionHashes = result.routing?.instructionHashes ?? [];
    const usage = result.usage ?? { usage: "not available" };

    return `<details data-status="${status}"><summary><span class="case-title">${escape(result.id)} / sample ${index + 1}: ${status}</span>` +
        `<span class="badge ${status}">${status}</span></summary><div class="case-body">` +
        `<p class="case-meta">${escape(result.mode)}; ${escape(result.latencyMs ?? "unknown")} ms. ${escape(comparison)}</p>` +
        `<ul class="checks">${result.checks.map(
            (check) => `<li class="${check.pass ? "" : "failed"}">` +
            `${check.pass ? "PASS" : "FAIL"} (${escape(check.dimension ?? "general")}): ${escape(check.name)}</li>`
        ).join("")}</ul>` +
        (result.text ? `<section class="reply"><h3>Assistant response</h3><pre class="prose">${escape(result.text)}</pre></section>` : "") +
        "<div class=\"comparison\"><section><h3>Generation source</h3>" +
        `<pre class="prose">${escape(generation?.source ?? "No generation")}</pre></section>` +
        `<section><h3>Generated artifacts for review</h3>${(result.artifacts ?? []).map(
            (artifact) =>
                `<p class="muted">${escape(artifact.kind)}</p><pre class="prose">${escape(artifactText(artifact))}</pre>`
        ).join("") ||
            "<p class=\"muted\">No generated artifacts</p>"}</section></div>` +
        `<div class="technical"><section><h3>Tool activity</h3><pre>${escape(JSON.stringify(calls, null, 2))}</pre></section>` +
        `<section><h3>Effective instruction hashes</h3><pre>${escape(JSON.stringify(instructionHashes, null, 2))}</pre></section>` +
        `<section><h3>Attempts</h3><pre>${escape(JSON.stringify(result.attempts ?? {}, null, 2))}</pre></section>` +
        `<section><h3>Stage latency and outcomes</h3><pre>${escape(JSON.stringify(result.stageDiagnostics ?? [], null, 2))}</pre></section>` +
        `<section><h3>Usage</h3><pre>${escape(JSON.stringify(usage, null, 2))}</pre></section></div></div></details>`;
}


function baselineDescription(baseline, compatible) {
    if (!baseline)
        return "No baseline selected.";

    if (!compatible)
        return "Baseline configuration or rubric differs; comparison disabled.";

    return `Baseline ${baseline.source}, run ${baseline.createdAt}. Configuration and rubric match. All repeats remain visible below.`;
}

