import { AI_PROVIDER, type AiProvider } from "@skladno/shared";
import type { ModelVendor } from "./state/contracts/model-vendor.js";

export const providerMessages: Record<
    AiProvider,
    | "settings.provider.openai"
    | "settings.provider.opencode"
    | "settings.provider.anthropic"
    | "settings.provider.google"
    | "settings.provider.xai"
    | "settings.provider.deepseek"
> = {
    [AI_PROVIDER.OPENAI]: "settings.provider.openai",
    [AI_PROVIDER.OPENCODE]: "settings.provider.opencode",
    [AI_PROVIDER.ANTHROPIC]: "settings.provider.anthropic",
    [AI_PROVIDER.GOOGLE]: "settings.provider.google",
    [AI_PROVIDER.XAI]: "settings.provider.xai",
    [AI_PROVIDER.DEEPSEEK]: "settings.provider.deepseek",
};


export function getModelLabel(model: string): string {
    const numberPattern = /^(gpt|o)-?([\d.]+)(?:-(mini|nano))?$/i;
    return model.replace(
        numberPattern,
        (_match, family: string, version: string, size?: string) =>
            `${family.toUpperCase() === "GPT" ? "GPT" : family.toLowerCase()}-${version}${size ? ` ${size}` : ""}`,
    );
}


export function getModelProvider(model: string, connectionProvider: AiProvider): AiProvider {
    if (connectionProvider !== AI_PROVIDER.OPENCODE)
        return connectionProvider;

    const opencodePattern = /^opencode\//;
    const id = model.replace(opencodePattern, "");
    if (id.startsWith("gpt-"))
        return AI_PROVIDER.OPENAI;

    if (id.startsWith("claude-"))
        return AI_PROVIDER.ANTHROPIC;

    if (id.startsWith("gemini-"))
        return AI_PROVIDER.GOOGLE;

    if (id.startsWith("grok-"))
        return AI_PROVIDER.XAI;

    if (id.startsWith("deepseek-"))
        return AI_PROVIDER.DEEPSEEK;

    return AI_PROVIDER.OPENCODE;
}


export function getModelVendor(provider: AiProvider): ModelVendor {
    return provider === AI_PROVIDER.OPENCODE ? "other" : provider;
}
