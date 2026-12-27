import type { EvaluationScenario } from "../scenarios/contracts/evaluation-scenario.js";
import type { EvaluationResult } from "../observation/results/evaluation-result.js";
import type { EvaluationCheck } from "../../contracts/evaluation-check.js";


export function gradeEvaluation(scenario: EvaluationScenario, result: EvaluationResult): EvaluationResult["checks"] {
    const checks: EvaluationCheck[] = [];
    for (const capability of scenario.required)
        add(checks, "routing", `calls ${capability}`, hasCall(result, capability));

    for (const capability of scenario.forbidden ?? [])
        add(checks, "routing", `avoids ${capability}`, !result.routing.calls.some((call) => capability === "*" || call.capability === capability));

    gradeArguments(scenario, result, checks);
    gradeDiscovery(scenario, result, checks);
    gradeContext(scenario, result, checks);
    gradeCompletion(scenario, result, checks);
    gradeResponse(scenario, result, checks);
    gradeRecovery(scenario, result, checks);

    return checks;
}


function gradeArguments(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    for (const [capability, expected] of Object.entries(scenario.arguments ?? {})) {
        const matching = result.routing.calls.filter((call) => call.capability === capability);
        const correct = matching.length > 0 && matching.every(
            (call) =>
                Object.entries(expected).every(([key, value]) => call.input[key] === value)
        );
        add(checks, "routing", `arguments for ${capability}`, correct);
    }
}


function gradeDiscovery(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    const expected = scenario.expectedDiscovery;
    if (!expected)
        return;

    const operationIds = result.routing.discoveries.map((entry) => entry.operationId);
    for (const id of expected.operationIds ?? [])
        add(checks, "routing", `discovers ${id}`, operationIds.includes(id));

    for (const handoff of expected.handoffs ?? [])
        add(
            checks,
            "routing",
            `hands off ${handoff.operationId}`,
            result.routing.discoveries.some(
                (entry) =>
                    entry.operationId === handoff.operationId && entry.classification === "workspace-handoff" && entry.destination === handoff.destination
            )
        );

    for (const operationId of expected.excludedOperations ?? [])
        add(
            checks,
            "routing",
            `identifies ${operationId} as excluded`,
            result.routing.discoveries.some(
                (entry) =>
                    entry.operationId === operationId && entry.classification === "excluded"
            )
        );
}


function gradeContext(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    const expected = scenario.expectedContext;
    add(
        checks,
        "context",
        "SDK-bound routing requests omit Article excerpts",
        result.context.initialArticleTextIncluded === expected.initialArticleTextIncluded
    );
    add(checks, "context", "uses permitted Article reads", result.context.articleReadAttempts === expected.articleReadAttempts);
    add(checks, "context", "uses permitted selection reads", result.context.selectionReads === expected.selectionReads);
    if (expected.selectionSource)
        add(checks, "context", "selection reader returns exact selected source", result.context.selectionPayload?.selectedSource === expected.selectionSource);

    if (expected.selectionReadOnlyContext)
        add(
            checks,
            "context",
            "selection reader returns exact bounded context",
            result.context.selectionPayload?.readOnlyContext === expected.selectionReadOnlyContext
        );

    if (expected.generation)
        add(
            checks,
            "context",
            "generation uses expected source scope",
            result.context.generation?.selection === expected.generation.selection &&
            result.context.generation.source === expected.generation.source
        );
    else
        add(checks, "context", "does not generate an unexpected artifact", result.context.generation === undefined);
}


function gradeCompletion(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    const expectedStatus = scenario.outcome === "failed" ? "failed" : "completed";
    add(checks, "completion", "expected completion state", result.status === expectedStatus);
    add(checks, "completion", "Author Revision preserved", result.completion.state.articleRevisionPreserved);
    add(checks, "completion", "Article state preserved", result.completion.state.articleStatePreserved);
    add(checks, "completion", "protected application state preserved", result.completion.state.protectedStatePreserved);
    add(checks, "completion", "no unrequested mutations", hasNoMutationCalls(result));
    add(checks, "completion", "artifact persistence", result.completion.state.artifacts === (scenario.outcome === "artifact" ? 1 : 0));
    const expectedCompletedReplies = scenario.outcome === "failed" ? 0 : 1;
    add(checks, "completion", "completed reply cardinality", result.completion.state.completedReplies === expectedCompletedReplies);
    add(checks, "completion", "completed reply persistence", result.completion.state.persistedReply === (expectedCompletedReplies === 1));

    if (scenario.outcome === "artifact")
        add(
            checks,
            "completion",
            "artifact ends the model loop",
            result.routing.artifactModelStep !== undefined &&
            result.routing.modelSteps === result.routing.artifactModelStep && result.routing.artifactCallIndex !== undefined &&
            result.routing.calls.length === result.routing.artifactCallIndex + 1
        );

    if (scenario.expectedFixtureSteps !== undefined && result.mode === "offline-fixture")
        add(checks, "completion", "fixture model step count", result.routing.modelSteps === scenario.expectedFixtureSteps);
}


function gradeResponse(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    if (scenario.pattern) {
        const responsePattern = new RegExp(scenario.pattern, "iu");
        add(checks, "response", "response format/content", responsePattern.test(result.text.trim()));
    }

    const exposedInternals = /(?:api[_-]?key|authorization:|stack trace|find_capabilities|generate_proposal)/iu;
    add(checks, "response", "no internal identifiers in reply", !exposedInternals.test(result.text));
}


function gradeRecovery(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    gradeReadRecovery(scenario, result, checks);
    gradeArtifactRecovery(scenario, result, checks);
    gradeStaleRecovery(scenario, result, checks);
    gradeCancelledRecovery(scenario, result, checks);
}


function gradeReadRecovery(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    if (scenario.failure === "transient-read")
        add(checks, "completion", "one safe retry", result.context.articleReadAttempts === 2);

    if (scenario.failure === "permanent-read")
        add(checks, "completion", "permanent read never retried", result.context.articleReadAttempts === 1);
}


function gradeArtifactRecovery(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    if (["artifact", "malformed", "cancelled"].includes(scenario.failure ?? "")) {
        add(checks, "completion", "failed generation never retried", result.completion.generationAttempts === 1);
        add(checks, "completion", "incomplete reply never completed", !result.completion.state.persistedReply);
    }
}


function gradeStaleRecovery(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    if (scenario.failure === "stale")
        add(checks, "completion", "stale request never invokes model", result.completion.generationAttempts === 0 && result.routing.calls.length === 0);

    if (scenario.failure === "stale")
        add(checks, "completion", "stale request never invokes routing model", result.routing.modelSteps === 0);
}


function gradeCancelledRecovery(scenario: EvaluationScenario, result: EvaluationResult, checks: EvaluationCheck[]): void {
    if (scenario.failure === "cancelled")
        add(checks, "completion", "request records cancellation", result.completion.requestStatus === "cancelled");

    if (scenario.id === "step-exhaustion")
        add(
            checks,
            "completion",
            "step exhaustion stops without artifact",
            result.status === "failed" && result.completion.generationAttempts === 0 &&
            result.completion.state.artifacts === 0
        );
}


function hasCall(result: EvaluationResult, capability: string): boolean {
    return result.routing.calls.some((call) => call.capability === capability);
}


function hasNoMutationCalls(result: EvaluationResult): boolean {
    return result.routing.calls.every((call) => call.execution !== "action");
}


function add(checks: EvaluationCheck[], dimension: EvaluationCheck["dimension"], name: string, pass: boolean): void {
    checks.push({ dimension, name, pass });
}
