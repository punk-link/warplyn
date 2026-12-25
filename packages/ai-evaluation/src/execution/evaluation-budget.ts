import { wrapLanguageModel, type LanguageModel } from "ai";


interface EvaluationBudgetLimits {
    dollars: number;
    inputPerMillion: number;
    outputPerMillion: number;
    maxInputBytes: number;
    maxOutputTokens: number;
    maxCalls: number;
}


export class EvaluationBudget {
    readonly usage = { calls: 0, inputTokens: 0, outputTokens: 0, estimatedDollars: 0, reservedDollars: 0, unknownCalls: 0 };


    exhausted = false;


    constructor(private readonly limits: EvaluationBudgetLimits) {
        for (const value of Object.values(limits)) {
            if (!Number.isFinite(value) || value <= 0)
                throw new Error("Evaluation budget limits and prices must be finite positive numbers.");
        }
    }


    reserve(inputBytes: number): number {
        const cost = (inputBytes * this.limits.inputPerMillion + this.limits.maxOutputTokens * this.limits.outputPerMillion) / 1_000_000;
        if (this.exhausted || inputBytes > this.limits.maxInputBytes || this.usage.calls >= this.limits.maxCalls ||
            this.usage.estimatedDollars + this.usage.reservedDollars + cost > this.limits.dollars) {
            this.exhausted = true;
            throw new Error("Evaluation budget exhausted. Increase the explicit allowance or select fewer cases.");
        }

        this.usage.calls++;
        this.usage.reservedDollars += cost;

        return cost;
    }


    settle(reservation: number, input?: number, output?: number): void {
        this.usage.reservedDollars -= reservation;
        if (input === undefined || output === undefined) {
            this.exhausted = true;
            this.usage.unknownCalls++;
            this.usage.estimatedDollars += reservation;

            return;
        }

        this.usage.inputTokens += input;
        this.usage.outputTokens += output;
        this.usage.estimatedDollars += (input * this.limits.inputPerMillion + output * this.limits.outputPerMillion) / 1_000_000;
    }


    wrap(model: LanguageModel) {
        if (typeof model === "string")
            throw new Error("Evaluation requires an explicit provider model.");

        return wrapLanguageModel(
            {
                model,
                middleware: {
                    transformParams: async ({ params }) => ({ ...params, maxOutputTokens: this.limits.maxOutputTokens }),
                    wrapGenerate: async ({ doGenerate, params }) => {
                        const reservation = this.reserve(Buffer.byteLength(JSON.stringify(params)));
                        try {
                            const result = await doGenerate();
                            this.settle(reservation, result.usage.inputTokens.total, result.usage.outputTokens.total);
                            return result;
                        } catch {
                            this.settle(reservation);
                            throw new Error("Evaluation model call failed. Check provider access and local configuration.");
                        }
                    },
                    wrapStream: async ({ doStream, params }) => {
                        const reservation = this.reserve(Buffer.byteLength(JSON.stringify(params)));
                        let settled = false;
                        const settle = (input?: number, output?: number) => {
                            if (!settled)
                                this.settle(reservation, input, output);

                            settled = true;
                        };
                        try {
                            const result = await doStream();
                            return {
                                ...result,
                                stream: observeEvaluationStream(
                                    result.stream,
                                    (part) => {
                                        if (part.type === "finish")
                                            settle(part.usage.inputTokens.total, part.usage.outputTokens.total);
                                    },
                                    settle
                                )
                            };
                        } catch {
                            settle();
                            throw new Error("Evaluation stream failed. Check provider access and local configuration.");
                        }
                    },
                }
            }
        );
    }
}


function observeEvaluationStream<T>(stream: ReadableStream<T>, observe: (part: T) => void, finish: () => void): ReadableStream<T> {
    const reader = stream.getReader();
    return new ReadableStream<T>(
        {
            pull: async (controller) => {
                try {
                    const next = await reader.read();
                    if (next.done) {
                        finish();
                        controller.close();
                        return;
                    }

                    observe(next.value);
                    controller.enqueue(next.value);
                } catch {
                    finish();
                    controller.error(new Error("Evaluation stream interrupted. Check provider access and retry explicitly."));
                }
            },
            cancel: async () => {
                finish();
                await reader.cancel();
            },
        }
    );
}
