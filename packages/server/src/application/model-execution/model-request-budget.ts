interface ModelRequestLimits {
    attempts: number;
    corrections: number;
    tokens: number;
}


/** One in-memory ledger shared by every model call belonging to an Author request. */
export class ModelRequestBudget {
    private attempts = 0;


    private corrections = 0;


    private tokens = 0;


    constructor(private readonly limits: Readonly<ModelRequestLimits>) {
        for (const value of Object.values(limits)) {
            if (!Number.isSafeInteger(value) || value < 0)
                throw new RangeError("Invalid model request limit.");
        }
    }


    reserve(tokens: number, correction = false): { settle(usedTokens?: number): void } {
        if (!Number.isSafeInteger(tokens) || tokens < 0)
            throw new RangeError("Invalid model token reservation.");

        if (this.attempts >= this.limits.attempts || tokens > this.limits.tokens - this.tokens ||
            correction && this.corrections >= this.limits.corrections)
            throw new Error("Model request budget exhausted.");

        this.attempts += 1;
        this.tokens += tokens;
        if (correction)
            this.corrections += 1;

        let settled = false;

        return {
            settle: (usedTokens?: number) => {
                if (settled)
                    return;

                settled = true;
                if (usedTokens !== undefined && Number.isSafeInteger(usedTokens) && usedTokens >= 0)
                    this.tokens += usedTokens - tokens;
            }
        };
    }
}
