import { AI_PROVIDER, type AiProvider } from "@skladno/shared";
import { ProviderMark } from "./ProviderMark.js";


export function ProviderIcon(
    {
        provider,
        viaProvider,
        className = "text-muted",
    }: {
        provider: AiProvider;
        viaProvider?: AiProvider;
        className?: string;
    }
) {
    const markSize = provider === AI_PROVIDER.OPENAI ? "size-6" : "size-4";
    if (viaProvider === AI_PROVIDER.OPENCODE && provider !== AI_PROVIDER.OPENCODE)
        return (
            <span aria-hidden="true" className={`relative inline-grid size-5 shrink-0 place-items-center ${className}`}>
                <ProviderMark provider={provider} className={markSize} />
                <ProviderMark
                    provider={AI_PROVIDER.OPENCODE}
                    viaProvider={viaProvider}
                    className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full bg-surface-raised p-px"
                />
            </span>
        );

    return <ProviderMark provider={provider} className={`${markSize} shrink-0 ${className}`} />;
}
