export function summarizeEvaluationOutcomes({ routingSamples = [], writingSamples = [], integratedSamples = [], reliabilitySamples = [] }, options = {}) {
    const offline = options.offline ?? false;
    return {
        routing: summarizeSuite(routingSamples, (sample) => sample.checks.filter((check) => check.dimension === "routing"), offline),
        writing: summarizeSuite(writingSamples, (sample) => sample.checks.filter((check) => check.dimension === "writing"), offline),
        integrated: summarizeSuite(integratedSamples, (sample) => sample.checks, offline),
        reliability: summarizeSuite(reliabilitySamples, (sample) => sample.checks, offline),
    };
}


function summarizeSuite(samples, selectChecks, offline) {
    const reviewedSamples = samples.map(
        (sample, index) => {
            const checks = selectChecks(sample);
            const failedChecks = checks.filter((check) => !check.pass);
            return {
                id: sample.id,
                sample: sample.sample ?? index + 1,
                passed: checks.length > 0 && failedChecks.length === 0,
                failedChecks: failedChecks.map(({ name, dimension }) => ({ dimension: dimension ?? null, name })),
                costDollars: sampleCost(sample, offline)
            };
        }
    );
    const failedRepeats = reviewedSamples.filter((sample) => !sample.passed);
    const allChecks = samples.flatMap(selectChecks);
    const passedChecks = allChecks.filter((check) => check.pass).length;
    const knownCosts = reviewedSamples.map(({ costDollars }) => costDollars).filter(Number.isFinite);
    const failureCounts = sampleFailureCounts(samples);

    return {
        samples: samples.length,
        passedSamples: reviewedSamples.length - failedRepeats.length,
        failedSamples: failedRepeats.length,
        passedChecks,
        totalChecks: allChecks.length,
        ...failureCounts,


        costDollars: knownCosts.length === reviewedSamples.length ? knownCosts.reduce((total, value) => total + value, 0) : null,
        unknownCostSamples: reviewedSamples.length - knownCosts.length,
        failedRepeats,
    };
}


function sampleCost(sample, offline) {
    const usage = sample.usage;
    if (Number.isFinite(usage?.costDollars))
        return usage.costDollars;

    if (Number.isFinite(usage?.estimatedDollars))
        return usage.estimatedDollars;

    if (offline && usage?.providerCalls === 0)
        return 0;

    return null;
}


function sampleFailureCounts(samples) {
    const qualityFailureSamples = samples.filter(
        (sample) => sample.checks.some(
            (check) => !check.pass &&
        ["routing", "context", "response", "writing"].includes(check.dimension)
        )
    );
    const recoveryFailureSamples = samples.filter(
        (sample) => sample.checks.some(
            (check) => !check.pass &&
        ["completion", "recovery"].includes(check.dimension)
        )
    );
    const providerFailureSamples = samples.filter(
        (sample) => sample.failureOrigin === "provider" &&
        (["provider", "network"].includes(sample.failureCategory) ||
            sample.stageDiagnostics?.some((stage) => ["provider", "network"].includes(stage.failure)))
    );
    const simulatedFailureSamples = samples.filter((sample) => sample.failureOrigin === "simulated");
    const unknownUsageSamples = samples.filter(
        (sample) => sample.usage?.unknownCalls > 0 ||
        (sample.usage?.calls ?? sample.usage?.providerCalls ?? 0) > 0 &&
        (!Number.isFinite(sample.usage?.inputTokens) || !Number.isFinite(sample.usage?.outputTokens))
    );
    const unknownTokenSamples = samples.filter(
        (sample) => !Number.isFinite(sample.usage?.inputTokens) ||
        !Number.isFinite(sample.usage?.outputTokens)
    );

    return {
        providerFailureSamples: providerFailureSamples.length,
        simulatedFailureSamples: simulatedFailureSamples.length,
        recoveryFailureSamples: recoveryFailureSamples.length,
        qualityFailureSamples: qualityFailureSamples.length,
        unknownUsageSamples: unknownUsageSamples.length,
        unknownTokenSamples: unknownTokenSamples.length,
    };
}
