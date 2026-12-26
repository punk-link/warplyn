import { z } from "zod";
import { AI_PROVIDER } from "@skladno/shared";
import { createProviderModel } from "@skladno/server/testing/models";
import { createEditorialEngine } from "@skladno/server/testing/models";
import { createAssistantAgent } from "@skladno/server/testing/models";
import { createIntentVerifier } from "@skladno/server/testing/models";
import { getSupportingTextProviderOptions } from "@skladno/server/testing/models";
import { EvaluationBudget } from "./evaluation-budget.js";
import { captureEvaluationModelCalls } from "../diagnostics/evaluation-model-call-capture.js";
import { createEvaluationTelemetry } from "../diagnostics/evaluation-diagnostics.js";

const configuration = z
    .object(
        {
            provider: z.enum(AI_PROVIDER),
            model: z.string().min(1),
            reasoningEffort: z.enum(["low", "medium", "high"]).default("low"),
            inputPerMillion: z.number().positive(),
            outputPerMillion: z.number().positive(),
            maxInputBytes: z.number().int().positive().max(200_000).default(40_000),
            maxOutputTokens: z.number().int().positive().max(4096).default(1024),
            maxCalls: z.number().int().positive().max(500).default(80),
            scenarios: z.array(z.string()).min(1).max(30),
            repeats: z.number().int().min(1).max(5).default(1),
            repeatScenarios: z.array(z.string()).max(30).default([]),
            liveWorkflow: z.boolean().default(false),
        }
    )
    .strict();


export function createEvaluationExecution(raw: unknown, dollars: number, apiKey: string | undefined) {
    const config = parseEvaluationConfiguration(raw);
    if (!apiKey)
        throw new Error("Set WARPLYN_EVAL_API_KEY explicitly. Application credentials are never read.");

    const budget = createEvaluationBudget(config, dollars);
    const model = budget.wrap(createProviderModel({ provider: config.provider, model: config.model, apiKey }));
    const routing = captureEvaluationModelCalls(model);
    const telemetry = createEvaluationTelemetry();
    const { engine, verifier, agent } = createEvaluationEngines(model, routing, config, telemetry);

    return {
        config,
        budget,
        engine,
        agent,
        verifier,
        modelStepCount: routing.count,
        modelCalls: () => routing.calls,
        telemetry: telemetry.source,
        telemetryEvents: telemetry.events,
    };
}


export function parseEvaluationConfiguration(raw: unknown) {
    return configuration.parse(raw);
}


function createEvaluationBudget(
    config: Pick<
        ReturnType<typeof parseEvaluationConfiguration>,
        "inputPerMillion" | "outputPerMillion" | "maxInputBytes" | "maxOutputTokens" | "maxCalls"
    >,
    dollars: number,
) {
    return new EvaluationBudget(
        {
            dollars,
            inputPerMillion: config.inputPerMillion,
            outputPerMillion: config.outputPerMillion,
            maxInputBytes: config.maxInputBytes,
            maxOutputTokens: config.maxOutputTokens,
            maxCalls: config.maxCalls,
        }
    );
}


function createEvaluationEngines(
    model: ReturnType<EvaluationBudget["wrap"]>,
    routing: ReturnType<typeof captureEvaluationModelCalls>,
    config: Pick<ReturnType<typeof parseEvaluationConfiguration>, "provider" | "reasoningEffort">,
    telemetry: ReturnType<typeof createEvaluationTelemetry>,
) {
    const engine = createEditorialEngine(
        {
            languageModel: routing.model,
            provider: config.provider,
            reasoningEffort: config.reasoningEffort,
            storeResponses: false,
            telemetry: telemetry.source,
        }
    );
    const verifier = createIntentVerifier(
        model,
        getSupportingTextProviderOptions(config.provider, config.reasoningEffort),
        telemetry.source,
    );
    const agent = createAssistantAgent(
        {
            languageModel: routing.model,
            provider: config.provider,
            reasoningEffort: config.reasoningEffort,
            storeResponses: false,
            telemetry: telemetry.source,
        }
    );

    return { engine, verifier, agent };
}
