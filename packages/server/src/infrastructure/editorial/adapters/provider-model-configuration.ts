import type { AiProvider } from "@skladno/shared";


export interface ProviderModelConfiguration {
    provider: AiProvider;
    apiKey: string;
    model: string;
}
