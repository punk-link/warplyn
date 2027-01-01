import { wrapLanguageModel, type LanguageModel } from "ai";
import { modelOutputLimits } from "../../../application/model-execution/policies/model-output-limits.js";
import { createModelRequestBudget, getModelRequestBudget } from "../../../application/model-execution/budgets/model-request-context.js";


export function budgetLanguageModel(model: LanguageModel): LanguageModel {
    const budget = getModelRequestBudget() ?? createModelRequestBudget();
    if (typeof model === "string")
        throw new TypeError("Model execution requires an explicit provider model.");

    return wrapLanguageModel(
        {
            model,
            middleware: {
                transformParams: async ({ params }) => ({
                    ...params,
                    maxOutputTokens: Math.min(params.maxOutputTokens ?? modelOutputLimits.maxOutputTokens, modelOutputLimits.maxOutputTokens),
                }),
                wrapGenerate: async ({ params, doGenerate }) => {
                    params.abortSignal?.throwIfAborted();
                    const reservation = budget.reserve(reservedTokens(params));
                    const result = await doGenerate();
                    params.abortSignal?.throwIfAborted();
                    reservation.settle(totalUsage(result.usage));

                    return result;
                },
                wrapStream: async ({ params, doStream }) => {
                    params.abortSignal?.throwIfAborted();
                    const reservation = budget.reserve(reservedTokens(params));
                    const result = await doStream();

                    return {
                        ...result,
                        stream: result.stream.pipeThrough(
                            new TransformStream(
                                {
                                    transform(part, controller) {
                                        params.abortSignal?.throwIfAborted();
                                        if (part.type === "finish")
                                            reservation.settle(totalUsage(part.usage));

                                        controller.enqueue(part);
                                    },
                                }
                            )
                        )
                    };
                },
            }
        }
    );
}


function totalUsage(usage: { inputTokens?: { total?: number }; outputTokens?: { total?: number } } | undefined): number | undefined {
    const input = usage?.inputTokens?.total;
    const output = usage?.outputTokens?.total;
    if (input === undefined || output === undefined || !Number.isSafeInteger(input) || input < 0 ||
        !Number.isSafeInteger(output) || output < 0 || !Number.isSafeInteger(input + output))
        return undefined;

    return input + output;
}


function reservedTokens(params: { prompt: unknown; tools?: unknown; maxOutputTokens?: number }): number {
    const promptBytes = Buffer.byteLength(JSON.stringify(params.prompt));
    const toolBytes = params.tools === undefined ? 0 : Buffer.byteLength(JSON.stringify(params.tools));
    return promptBytes + toolBytes + (params.maxOutputTokens ?? modelOutputLimits.maxOutputTokens);
}
