import { wrapLanguageModel, type LanguageModel } from "ai";
import type { LanguageModelV4, LanguageModelV4CallOptions } from "@ai-sdk/provider";


export interface CapturedEvaluationModel {
    model: LanguageModelV4;
    calls: LanguageModelV4CallOptions[];
    count(): number;
}


export function captureEvaluationModelCalls(model: Exclude<LanguageModel, string>,
    transform?: (call: LanguageModelV4CallOptions) => LanguageModelV4CallOptions): CapturedEvaluationModel {
    const calls: LanguageModelV4CallOptions[] = [];
    return {
        model: wrapLanguageModel({ model, middleware: {
            transformParams: async ({ params }) => transform?.(params) ?? params,
            wrapGenerate: async ({ params, doGenerate }) => {
                calls.push(params);
                return doGenerate();
            },
            wrapStream: async ({ params, doStream }) => {
                calls.push(params);
                return doStream();
            },
        } }),
        calls,
        count: () => calls.length,
    };
}
