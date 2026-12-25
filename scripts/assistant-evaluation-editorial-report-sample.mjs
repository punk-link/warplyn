export function toEditorialReportSample(result) {
    return {
        ...result.scenario,
        ...result.execution,
        ...result.response,
        models: result.models,
        skill: result.skill,
        usage: result.usage,
        humanReview: result.humanReview,
    };
}
