import type { AssistantCompletedArtifact, AssistantOutcomeReport, AssistantRunOutcome } from "@skladno/shared";

const MAX_RUNS = 256;
export const MAX_OUTCOME_DURATION_MS = 600_000;
export const MAX_OUTCOME_STEPS = 6;


interface RunMeasurement {
    outcome: AssistantRunOutcome;
    artifact: AssistantCompletedArtifact;
    durationMs: number;
    steps: { count: number; durationMs: number };
    discoveryMisses: number;
}


export function boundedMeasurement(value: number, maximum: number): number {
    return Number.isFinite(value) ? Math.max(0, Math.min(maximum, Math.round(value))) : 0;
}


export class AssistantOutcomeAggregates {
    private measurements: RunMeasurement[] = [];


    private generation = 0;


    epoch(): number {
        return this.generation;
    }


    clear(): void {
        this.measurements = [];
        this.generation += 1;
    }


    record(epoch: number, measurement: RunMeasurement): void {
        if (epoch !== this.generation)
            return;

        const report = emptyReport(0);
        if (typeof measurement.outcome !== "string" || typeof measurement.artifact !== "string" ||
            !Object.hasOwn(report.runs.outcomes, measurement.outcome) || !Object.hasOwn(report.artifacts, measurement.artifact))
            return;

        this.measurements.push(
            {
                outcome: measurement.outcome,
                artifact: measurement.artifact,
                durationMs: boundedMeasurement(measurement.durationMs, MAX_OUTCOME_DURATION_MS),
                steps: {
                    count: boundedMeasurement(measurement.steps.count, MAX_OUTCOME_STEPS),
                    durationMs: boundedMeasurement(measurement.steps.durationMs, MAX_OUTCOME_DURATION_MS),
                },
                discoveryMisses: boundedMeasurement(measurement.discoveryMisses, MAX_OUTCOME_STEPS),
            }
        );

        if (this.measurements.length > MAX_RUNS)
            this.measurements.shift();
    }


    snapshot(): AssistantOutcomeReport {
        const report = emptyReport(this.measurements.length);
        for (const run of this.measurements) {
            report.runs.durationMs += run.durationMs;
            report.runs.outcomes[run.outcome] += 1;
            report.steps.count += run.steps.count;
            report.steps.durationMs += run.steps.durationMs;
            report.discoveryMisses += run.discoveryMisses;
            report.artifacts[run.artifact] += 1;
        }

        return report;
    }
}


function emptyReport(count: number): AssistantOutcomeReport {
    return {
        retention: { kind: "memory", maxRuns: MAX_RUNS, maxStepsPerRun: MAX_OUTCOME_STEPS, maxDurationMs: MAX_OUTCOME_DURATION_MS },
        runs: {
            count,
            durationMs: 0,
            outcomes: { completed: 0, cancelled: 0, step_exhaustion: 0, validation_failure: 0, completion_failure: 0, failed: 0 },
        },
        steps: { count: 0, durationMs: 0 },
        discoveryMisses: 0,
        artifacts: { none: 0, proposal: 0, translation: 0, findings: 0, partial_findings: 0, alternatives: 0, edit: 0 },
    };
}
