import { createAnthropic } from "@ai-sdk/anthropic";
import { createDeepSeek } from "@ai-sdk/deepseek";
import { createGoogle } from "@ai-sdk/google";
import { createOpenAI } from "@ai-sdk/openai";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { createXai } from "@ai-sdk/xai";
import { APPLICATION_ERROR, AI_PROVIDER, HTTP_STATUS } from "@skladno/shared";
import type { LanguageModel } from "ai";

import { ApplicationServiceError } from "../../../../application/errors/application-service-error.js";
import type { ProviderModelConfiguration } from "./provider-model-configuration.js";


const openCodeZenBaseUrl = "https://opencode.ai/zen/v1";


function getOpenCodeZenModelId(model: string): string {
    return model.startsWith("opencode/") ? model.slice("opencode/".length) : model;
}


function throwUnsupportedOpenCodeZenModel(): never {
    throw new ApplicationServiceError(APPLICATION_ERROR.EDITORIAL_OPERATION_UNSUPPORTED, HTTP_STATUS.BAD_REQUEST);
}


function createOpenCodeZenModel(config: ProviderModelConfiguration, fetchImplementation?: typeof globalThis.fetch): LanguageModel {
    const model = getOpenCodeZenModelId(config.model);
    if (model.startsWith("gpt-") || model.startsWith("grok-") || model.startsWith("muse-spark"))
        return createOpenAI({ apiKey: config.apiKey, baseURL: openCodeZenBaseUrl, fetch: fetchImplementation }).responses(model);

    if (model.startsWith("claude-") || model.startsWith("qwen"))
        return createAnthropic({ apiKey: config.apiKey, baseURL: openCodeZenBaseUrl, fetch: fetchImplementation }).messages(model);

    if (model.startsWith("gemini-"))
        return createGoogle({ apiKey: config.apiKey, baseURL: openCodeZenBaseUrl, fetch: fetchImplementation })(model);

    if (["deepseek", "minimax", "glm", "kimi", "big-pickle", "mimo", "ling", "nemotron"].some((prefix) => model.startsWith(prefix)))
        return createOpenAICompatible(
            {
                apiKey: config.apiKey,
                baseURL: openCodeZenBaseUrl,
                name: "opencode",
                fetch: fetchImplementation
            }
        )(model);

    return throwUnsupportedOpenCodeZenModel();
}


export function createProviderModel(config: ProviderModelConfiguration, fetchImplementation?: typeof globalThis.fetch): LanguageModel {
    switch (config.provider) {
        case AI_PROVIDER.OPENAI:
            return createOpenAI({ apiKey: config.apiKey, fetch: fetchImplementation }).responses(config.model);
        case AI_PROVIDER.OPENCODE:
            return createOpenCodeZenModel(config, fetchImplementation);
        case AI_PROVIDER.ANTHROPIC:
            return createAnthropic({ apiKey: config.apiKey, fetch: fetchImplementation })(config.model);
        case AI_PROVIDER.GOOGLE:
            return createGoogle({ apiKey: config.apiKey, fetch: fetchImplementation })(config.model);
        case AI_PROVIDER.XAI:
            return createXai({ apiKey: config.apiKey, fetch: fetchImplementation }).responses(config.model);
        case AI_PROVIDER.DEEPSEEK:
            return createDeepSeek({ apiKey: config.apiKey, fetch: fetchImplementation })(config.model);
        default: {
            const _exhaustive: never = config.provider;
            return _exhaustive;
        }
    }
}
