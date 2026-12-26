export async function evaluateIdempotent<T>(evaluate: () => Promise<T>): Promise<T> {
    try {
        return await evaluate();
    } catch (error) {
        if (!(error instanceof Error) || !error.message.includes("Resulting promise was garbage collected."))
            throw error;

        return evaluate();
    }
}
