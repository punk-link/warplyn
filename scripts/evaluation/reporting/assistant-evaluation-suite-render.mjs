function escape(value) {
    return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}


function verdict(result) {
    if (result.status === "skipped")
        return "skipped";

    return result.checks.length && result.checks.every((check) => check.pass) ? "pass" : "fail";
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


export { renderEvaluationSuite, verdict, escape };
