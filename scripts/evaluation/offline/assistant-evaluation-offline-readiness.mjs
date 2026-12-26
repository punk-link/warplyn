import {
    hasValidEvaluationVersionMetadata,
    isValidEvaluationAttempts,
    isValidEvaluationFailureMetadata,
    isValidEvaluationStageDiagnostics,
} from "../release/assistant-evaluation-evidence.mjs";


export function offlineSuiteReadiness(report, sourceMatch, resultKey, planKey, acceptedStatuses, requiredVersions) {
    try {
        if (!report || !["exact", "identical-inputs"].includes(sourceMatch?.kind))
            return "missing or stale offline evidence";

        if (!hasOfflineVersionMetadata(report, requiredVersions))
            return "missing or incompatible offline version metadata";

        if (!hasOfflineUsage(report.usage))
            return "unresolved offline usage";

        const plan = report.samplePlan?.[planKey];
        if (!hasValidOfflinePlan(plan, acceptedStatuses))
            return "missing or invalid offline repeat plan";

        if (resultKey === "results" && !sameStringList(report.config.scenarios, plan.scenarioIds))
            return "offline scenario plan mismatch";

        return offlineSamplesReadiness(report[resultKey], plan, resultKey);
    } catch {
        return "invalid offline evidence";
    }
}


function offlineSamplesReadiness(samples, plan, resultKey) {
    if (!Array.isArray(samples) || samples.length !== plan.expectedSamples)
        return "missing or incomplete offline samples";

    if (samples.some((sample) => isUnexpectedOfflineSample(sample, plan)))
        return "unexpected offline scenario";

    return offlineScenarioReadiness(samples, plan, resultKey);
}


function offlineScenarioReadiness(samples, plan, resultKey) {
    for (const scenarioId of plan.scenarioIds) {
        const repeats = samples.filter((sample) => sample.id === scenarioId);
        if (repeats.length !== plan.repeatCount || !hasExpectedOfflineRepeatNumbers(repeats, plan.repeatCount))
            return `missing or duplicate offline repeats: ${scenarioId}`;

        const problem = offlineRepeatReadiness(repeats, plan.expectedStatuses[scenarioId], resultKey, scenarioId);
        if (problem)
            return problem;
    }

    return "ready";
}


function isUnexpectedOfflineSample(sample, plan) {
    return !sample || !plan.scenarioIds.includes(sample.id);
}


function offlineRepeatReadiness(repeats, expectedStatus, resultKey, scenarioId) {
    for (const sample of repeats) {
        if (sample.status !== expectedStatus)
            return `unexpected offline outcome: ${scenarioId}`;

        if (!hasPassingOfflineChecks(sample.checks))
            return `failed or missing offline checks: ${scenarioId}`;

        if (!hasOfflineSampleEvidence(sample, resultKey))
            return `incomplete offline sample metadata: ${scenarioId}`;
    }

    return undefined;
}


function hasOfflineVersionMetadata(report, requiredVersions) {
    return hasValidEvaluationVersionMetadata(report, requiredVersions) &&
        report.config?.liveWorkflow === false && typeof report.createdAt === "string" &&
        typeof report.rubric === "string" && report.rubric.trim().length > 0;
}


function hasOfflineUsage(usage) {
    return Boolean(
        usage && usage.calls === 0 && usage.unknownCalls === 0 && usage.reservedDollars === 0 &&
        usage.inputTokens === null && usage.outputTokens === null
    );
}


function hasValidOfflinePlan(plan, acceptedStatuses) {
    if (!plan || !Array.isArray(plan.scenarioIds) || plan.scenarioIds.length === 0 ||
        plan.scenarioIds.some((id) => typeof id !== "string" || !id.trim()) ||
        new Set(plan.scenarioIds).size !== plan.scenarioIds.length || !Number.isSafeInteger(plan.repeatCount) || plan.repeatCount < 1 ||
        plan.expectedSamples !== plan.scenarioIds.length * plan.repeatCount ||
        !plan.expectedStatuses || typeof plan.expectedStatuses !== "object" || Array.isArray(plan.expectedStatuses))
        return false;

    const statusIds = Object.keys(plan.expectedStatuses).sort();
    const scenarioIds = [...plan.scenarioIds].sort();

    return sameStringList(statusIds, scenarioIds) &&
        scenarioIds.every((id) => acceptedStatuses.includes(plan.expectedStatuses[id]));
}


function sameStringList(left, right) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length &&
        left.every((value, index) => value === right[index]);
}


function hasExpectedOfflineRepeatNumbers(samples, repeatCount) {
    const numbers = samples.map((sample) => sample.sample).sort((left, right) => left - right);
    return numbers.every((number, index) => Number.isSafeInteger(number) && number === index + 1) && numbers.length === repeatCount;
}


function hasPassingOfflineChecks(checks) {
    return Array.isArray(checks) && checks.length > 0 && checks.every((check) => check?.pass === true);
}


function hasOfflineSampleEvidence(sample, resultKey) {
    if (!isValidEvaluationAttempts(sample.attempts) || !isValidEvaluationFailureMetadata(sample) ||
        !["none", "simulated"].includes(sample.failureOrigin) || !hasOfflineSampleUsage(sample.usage))
        return false;

    if (resultKey === "reliabilityResults")
        return hasSimulatedStageLatency(sample.stageLatencyMs, sample.attempts);

    return isValidEvaluationStageDiagnostics(sample.stageDiagnostics);
}


function hasOfflineSampleUsage(usage) {
    return Boolean(usage && usage.providerCalls === 0 && usage.inputTokens === null && usage.outputTokens === null);
}


function hasSimulatedStageLatency(latency, attempts) {
    if (!latency || latency.kind !== "simulated" || !Number.isFinite(latency.total) || latency.total < 0 ||
        !Array.isArray(latency.providerAttempts) || !Array.isArray(latency.retryBackoff) ||
        latency.providerAttempts.length !== attempts.providerAttempts || latency.retryBackoff.length !== attempts.recoveryRetries)
        return false;

    return [...latency.providerAttempts, ...latency.retryBackoff].every((duration) => Number.isFinite(duration) && duration >= 0);
}

