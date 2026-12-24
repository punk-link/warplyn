export function gradeEvaluationOutput(output) {
    const result = typeof output === "string" ? JSON.parse(output) : output;
    const failed = result.checks.filter((check) => !check.pass);
    const routing = result.checks.filter((check) => check.dimension === "routing");
    const routingFailures = routing.filter((check) => !check.pass);

    return {
        pass: failed.length === 0,
        score: result.checks.length ? (result.checks.length - failed.length) / result.checks.length : 1,
        routingScore: routing.length ? (routing.length - routingFailures.length) / routing.length : null,
        editorialQuality: result.editorialQuality ?? "not-evaluated",
        reason: failed.map((check) => `${check.dimension ?? "objective"}: ${check.name}`).join("; ") || "All objective checks passed."
    };
}
