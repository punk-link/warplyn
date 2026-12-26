import { resolve } from "node:path";


export async function loadEvaluationPromptfoo(output) {
    process.env.PROMPTFOO_DISABLE_TELEMETRY = "true";
    process.env.PROMPTFOO_DISABLE_UPDATE = "true";
    process.env.PROMPTFOO_CONFIG_DIR = resolve(output, "promptfoo");
    const { evaluate } = await import("promptfoo");

    return evaluate;
}

