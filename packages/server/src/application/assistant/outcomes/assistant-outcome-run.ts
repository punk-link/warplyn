import type { AssistantCompletedArtifact, AssistantRunMetrics, AssistantRunOutcome } from "@skladno/shared";
import { AssistantOutcomeAggregates, boundedMeasurement, MAX_OUTCOME_DURATION_MS, MAX_OUTCOME_STEPS } from "./assistant-outcome-aggregates.js";
import type { AssistantOutcomeObservation } from "./assistant-outcome-observation.js";


export class AssistantOutcomeRun {
    private readonly startedAt = performance.now();


    private readonly epoch: number;


    private stepStartedAt?: number;


    private steps = { count: 0, durationMs: 0 };


    private discoveryMisses = 0;


    private exhausted = false;


    private completing = false;


    private interrupted = false;


    private invalid = false;


    private finished = false;


    constructor(private readonly aggregates: AssistantOutcomeAggregates, private readonly preparationDurationMs = 0) {
        this.epoch = aggregates.epoch();
    }


    observe(event: AssistantOutcomeObservation): void {
        if (this.finished)
            return;

        switch (event) {
            case "step_started":
                this.finishStep();
                if (this.steps.count < MAX_OUTCOME_STEPS) {
                    this.steps.count += 1;
                    this.stepStartedAt = performance.now();
                }

                break;
            case "step_finished":
                this.finishStep();
                break;
            case "discovery_miss":
                this.discoveryMisses = Math.min(MAX_OUTCOME_STEPS, this.discoveryMisses + 1);
                break;
            case "step_exhaustion":
                this.exhausted = true;
                break;
            case "interrupted":
                this.interrupted = true;
                break;
            case "completion_started":
                this.completing = true;
                break;
            case "validation_failed":
                this.invalid = true;
                break;
        }
    }


    failure(cancelled: boolean, invalid: boolean): AssistantRunOutcome {
        if (cancelled)
            return "cancelled";

        if (this.exhausted)
            return "step_exhaustion";

        if (this.completing)
            return "completion_failure";

        return invalid || this.invalid ? "validation_failure" : "failed";
    }


    complete(artifact: AssistantCompletedArtifact, cancelled: boolean): AssistantRunMetrics | undefined {
        return this.finish(this.interrupted ? this.failure(cancelled, false) : "completed", artifact);
    }


    finish(outcome: AssistantRunOutcome, artifact: AssistantCompletedArtifact = "none"): AssistantRunMetrics | undefined {
        if (this.finished)
            return;

        this.finished = true;
        this.finishStep();
        const durationMs = boundedMeasurement(performance.now() - this.startedAt + this.preparationDurationMs, MAX_OUTCOME_DURATION_MS);
        this.aggregates.record(
            this.epoch,
            {
                outcome,
                artifact,
                durationMs,
                steps: this.steps,
                discoveryMisses: this.discoveryMisses,
            }
        );

        return {
            outcome,
            artifact,
            durationMs,
            stepCount: this.steps.count,
            stepDurationMs: this.steps.durationMs,
            discoveryMisses: this.discoveryMisses,
        };
    }


    private finishStep(): void {
        if (this.stepStartedAt === undefined)
            return;

        this.steps.durationMs = boundedMeasurement(this.steps.durationMs + performance.now() - this.stepStartedAt, MAX_OUTCOME_DURATION_MS);
        this.stepStartedAt = undefined;
    }
}
