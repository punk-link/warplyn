import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import { evaluationFingerprint, evaluationGit } from "../release/assistant-evaluation-evidence.mjs";
import { selectEvaluationBaseline } from "../release/assistant-evaluation-baseline.mjs";
import { renderEvaluationDashboard } from "./assistant-evaluation-dashboard-render.mjs";

export { renderEvaluationDashboard } from "./assistant-evaluation-dashboard-render.mjs";


export function createEvaluationDashboard(args = process.argv.slice(2), cwd = process.cwd(), print = console.log) {
    const values = parseDashboardArguments(args);
    const mode = values.offline ? "offline" : values.targeted ? "targeted" : "full";
    const paths = dashboardPaths(mode);
    const reportPath = resolve(cwd, values.report ?? paths.report);
    if (!values.report && mode === "full" && !existsSync(reportPath) && existsSync(resolve(cwd, ".assistant-evaluations/latest-targeted.json"))) {
        print("No full-suite run is available yet. Showing the targeted retest separately.");
        return createEvaluationDashboard(["--targeted"], cwd, print);
    }

    const report = JSON.parse(readFileSync(reportPath, "utf8"));
    const context = loadDashboardContext(report, cwd, values.baseline, mode);
    if (context.hasRetest)
        createEvaluationDashboard(["--targeted"], cwd, () => undefined);

    const path = writeDashboard(report, context, paths, mode, cwd);
    const labels = { offline: "offline baseline", targeted: "targeted retest", full: "full suite" };
    print(`Dashboard generated: ${labels[mode]}.`);
    print(context.selection.message);
    print(`Open ${path}`);

    return path;
}


function parseDashboardArguments(args) {
    const { values } = parseArgs(
        {
            args,
            options: {
                report: { type: "string" },
                baseline: { type: "string" },
                targeted: { type: "boolean" },
                offline: { type: "boolean" },
            }
        }
    );
    return values;
}


function loadDashboardContext(report, cwd, baselinePath, mode) {
    const selection = selectEvaluationBaseline(report, { cwd, baselinePath: baselinePath });
    const releasePath = resolve(cwd, evaluationGit(cwd, "rev-parse", "--git-path", "release-assistant-evaluation.json"));
    const release = existsSync(releasePath) ? JSON.parse(readFileSync(releasePath, "utf8")) : undefined;
    const stale = report.source !== evaluationGit(cwd, "rev-parse", "HEAD") ||
        report.fingerprint !== evaluationFingerprint(cwd, report.config);
    const hasRetest = mode === "full" && existsSync(resolve(cwd, ".assistant-evaluations/latest-targeted.json"));

    return { selection, release, stale, hasRetest };
}


function writeDashboard(report, { selection, release, stale, hasRetest }, paths, mode, cwd) {
    const path = resolve(cwd, paths.dashboard);
    writeFileSync(
        path,
        renderEvaluationDashboard(
            report,
            {
                stale,
                baseline: selection.baseline,
                baselineMessage: selection.message,
                release,
                targeted: mode === "targeted",
                offline: mode === "offline",
                hasRetest
            }
        )
    );
    return path;
}


function dashboardPaths(mode) {
    if (mode === "offline")
        return { report: ".assistant-evaluations/latest-offline.json", dashboard: ".assistant-evaluations/dashboard-offline.html" };

    if (mode === "targeted")
        return { report: ".assistant-evaluations/latest-targeted.json", dashboard: ".assistant-evaluations/dashboard-targeted.html" };

    return { report: ".assistant-evaluations/latest.json", dashboard: ".assistant-evaluations/dashboard.html" };
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
    createEvaluationDashboard();
