export function summarizeEvaluationOutcomes({ routingSamples = [], writingSamples = [], integratedSamples = [] }, options = {}) {
    const offline = options.offline ?? false;
    return {
        routing: summarizeSuite(routingSamples, (sample) => sample.checks.filter((check) => check.dimension === "routing"), offline),
        writing: summarizeSuite(writingSamples, (sample) => sample.checks.filter((check) => check.dimension === "writing"), offline),
        integrated: summarizeSuite(integratedSamples, (sample) => sample.checks, offline),
    };
}


function summarizeSuite(samples, selectChecks, offline) {
    const reviewedSamples = samples.map((sample, index) => {
        const checks = selectChecks(sample);
        const failedChecks = checks.filter((check) => !check.pass);
        return { id: sample.id, sample: sample.sample ?? index + 1, passed: checks.length > 0 && failedChecks.length === 0,
            failedChecks: failedChecks.map(({ name, dimension }) => ({ dimension: dimension ?? null, name })),
            costDollars: sampleCost(sample, offline) };
    });
    const failedRepeats = reviewedSamples.filter((sample) => !sample.passed);
    const allChecks = samples.flatMap(selectChecks);
    const passedChecks = allChecks.filter((check) => check.pass).length;
    const knownCosts = reviewedSamples.map(({ costDollars }) => costDollars).filter(Number.isFinite);
    return {
        samples: samples.length,
        passedSamples: reviewedSamples.length - failedRepeats.length,
        failedSamples: failedRepeats.length,
        passedChecks,
        totalChecks: allChecks.length,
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
