export function gradeEvaluationOutput(output) {
    const result = typeof output === "string" ? JSON.parse(output) : output;
    const failed = result.checks.filter((check) => !check.pass);
    return { pass: failed.length === 0, score: (result.checks.length - failed.length) / result.checks.length,
        reason: failed.map((check) => check.name).join("; ") || "All objective checks passed." };
}
