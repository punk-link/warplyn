import { AI_PROVIDER, type AiProvider } from "@skladno/shared";
import { OpenAiIcon, OpenCodeIcon, AnthropicIcon, GoogleIcon, XaiIcon, DeepSeekIcon } from "../../../../../ui/icons.js";


export function ProviderMark(
    {
        provider,
        className,
        viaProvider,
    }: {
        provider: AiProvider;
        className: string;
        viaProvider?: AiProvider;
    }
) {
    const props = {
        "data-provider": provider,
        ...(viaProvider ? { "data-via-provider": viaProvider } : {}),
        className,
    };
    switch (provider) {
        case AI_PROVIDER.OPENAI:
            return <OpenAiIcon {...props} />;
        case AI_PROVIDER.OPENCODE:
            return <OpenCodeIcon {...props} />;
        case AI_PROVIDER.ANTHROPIC:
            return <AnthropicIcon {...props} />;
        case AI_PROVIDER.GOOGLE:
            return <GoogleIcon {...props} />;
        case AI_PROVIDER.XAI:
            return <XaiIcon {...props} />;
        case AI_PROVIDER.DEEPSEEK:
            return <DeepSeekIcon {...props} />;
        default: {
            const _exhaustive: never = provider;
            return _exhaustive;
        }
    }
}
