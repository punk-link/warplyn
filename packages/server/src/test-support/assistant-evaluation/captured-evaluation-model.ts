import type { LanguageModelV4, LanguageModelV4CallOptions } from "@ai-sdk/provider";


export interface CapturedEvaluationModel {
    model: LanguageModelV4;
    calls: LanguageModelV4CallOptions[];
    count(): number;
}
