import { AI_PROVIDER, type AiProvider } from "@skladno/shared";

const providerMessages: Record<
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


export function getConnectionProviderMessage(provider: AiProvider) {
    return providerMessages[provider];
}
