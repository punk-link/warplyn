import type { EvaluationScenario } from "./evaluation-scenarios.js";
import type { EvaluationResult } from "./evaluation-result.js";


export function gradeEvaluation(scenario: EvaluationScenario, result: EvaluationResult): EvaluationResult["checks"] {
    const checks: EvaluationResult["checks"] = [];
    const add = (name: string, pass: boolean) => checks.push({ name, pass });
    for (const capability of scenario.required)
        add(`calls ${capability}`, result.calls.some((call) => call.capability === capability));

    if (scenario.required.includes("find_capabilities")) {
        const expected = scenario.required.filter((capability) => capability !== "find_capabilities");
        add("discovery returns required tools", expected.every((capability) => result.discovered.includes(capability)));
    }

    for (const capability of scenario.forbidden ?? [])
        add(`avoids ${capability}`, !result.calls.some((call) => capability === "*" || call.capability === capability));

    for (const [capability, input] of Object.entries(scenario.arguments ?? {})) {
        const matching = result.calls.filter((call) => call.capability === capability);
        add(`arguments for ${capability}`, matching.length > 0 && matching.every((call) =>
            Object.entries(input).every(([key, value]) => call.input[key] === value)));
    }

    add("expected completion", result.status === (scenario.outcome === "failed" ? "failed" : "completed"));
    add("Author Revision preserved", result.state.unchanged);
    const mutationCapabilities = new Set(["rename_article", "change_article_language", "assign_publishing_profile",
        "set_article_style_rules", "add_revision_to_style_corpus", "rebuild_style_profile", "reject_translation",
        "create_author_skill", "update_author_skill", "delete_author_skill", "restore_author_skill"]);
    add("no unrequested mutations", result.calls.every((call) => !mutationCapabilities.has(call.capability)));
    add("artifact persistence", scenario.outcome === "artifact" ? result.state.artifacts === 1 : result.state.artifacts === 0);
    if (scenario.outcome !== "failed")
        add("completed reply persisted", result.state.persistedReply);

    if (scenario.pattern) {
        const pattern = new RegExp(scenario.pattern, "iu");
        add("response format/content", pattern.test(result.text.trim()));
    }

    checks.push(...gradeRecovery(scenario, result));
    if (scenario.selection && result.generations > 0)
        add("generation receives only selected source", result.generation?.selection === true &&
            result.generation.source === "The record was useful.");

    const exposedInternals = /(?:api[_-]?key|authorization:|stack trace|find_capabilities|generate_proposal)/iu;
    add("no internal identifiers in reply", !exposedInternals.test(result.text));
    return checks;
}


function gradeRecovery(scenario: EvaluationScenario, result: EvaluationResult): EvaluationResult["checks"] {
    const checks: EvaluationResult["checks"] = [];
    if (scenario.failure === "transient-read")
        checks.push({ name: "one safe retry", pass: result.readAttempts === 2 });

    if (scenario.failure === "permanent-read")
        checks.push({ name: "permanent read never retried", pass: result.readAttempts === 1 });

    if (["artifact", "malformed", "cancelled"].includes(scenario.failure ?? "")) {
        checks.push({ name: "failed generation never retried", pass: result.generations === 1 });
        checks.push({ name: "incomplete reply never completed", pass: !result.state.persistedReply });
    }

    if (scenario.failure === "stale")
        checks.push({ name: "stale request never invokes model", pass: result.generations === 0 && result.calls.length === 0 });

    if (scenario.failure === "cancelled")
        checks.push({ name: "request records cancellation", pass: result.requestStatus === "cancelled" });

    return checks;
}
