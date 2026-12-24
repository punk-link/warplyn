import { z } from "zod";
import { AI_PROVIDER } from "@skladno/shared";
import { createProviderModel } from "../../infrastructure/editorial/adapters/provider-model.js";
import { AiSdkEditorialEngine } from "../../infrastructure/editorial/engines/ai-sdk-editorial-engine.js";
import { AiSdkAssistantAgent } from "../../infrastructure/assistant/ai-sdk-assistant-agent.js";
import { AiSdkAssistantActionIntentVerifier } from "../../infrastructure/assistant/ai-sdk-assistant-action-intent-verifier.js";
import { getSupportingTextProviderOptions } from "../../infrastructure/model-execution/ai-sdk-provider.js";
import { EvaluationBudget } from "./evaluation-budget.js";
import { captureEvaluationModelCalls } from "./evaluation-model-call-capture.js";
import { createEvaluationTelemetry } from "./evaluation-diagnostics.js";

const configuration = z.object(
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
).strict();


export function createEvaluationExecution(raw: unknown, dollars: number, apiKey: string | undefined) {
    const config = parseEvaluationConfiguration(raw);
    if (!apiKey)
        throw new Error("Set WARPLYN_EVAL_API_KEY explicitly. Application credentials are never read.");

    const budget = new EvaluationBudget(
        {
            dollars,
            inputPerMillion: config.inputPerMillion,
            outputPerMillion: config.outputPerMillion,
            maxInputBytes: config.maxInputBytes,
            maxOutputTokens: config.maxOutputTokens,
            maxCalls: config.maxCalls
        }
    );
    const model = budget.wrap(createProviderModel({ provider: config.provider, model: config.model, apiKey }));
    const routing = captureEvaluationModelCalls(model);
    const telemetry = createEvaluationTelemetry();
    const engine = new AiSdkEditorialEngine(
        {
            languageModel: routing.model,
            provider: config.provider,
            reasoningEffort: config.reasoningEffort,
            storeResponses: false,
            telemetry: telemetry.source
        }
    );
    const verifier = new AiSdkAssistantActionIntentVerifier(
        model,
        getSupportingTextProviderOptions(config.provider, config.reasoningEffort),
        telemetry.source
    );
    const agent = new AiSdkAssistantAgent(
        {
            languageModel: routing.model,
            provider: config.provider,
            reasoningEffort: config.reasoningEffort,
            storeResponses: false,
            telemetry: telemetry.source
        }
    );

    return {
        config,
        budget,
        engine,
        agent,
        verifier,
        modelStepCount: routing.count,
        modelCalls: () => routing.calls,
        telemetry: telemetry.source,
        telemetryEvents: telemetry.events
    };
}


export function parseEvaluationConfiguration(raw: unknown) {
    return configuration.parse(raw);
}
