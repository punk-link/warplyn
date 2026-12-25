import { MODEL_EXECUTION_ERROR } from "../../../model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../model-execution/errors/model-execution-error.js";


export class AssistantArtifactExecutor {
    private call?: { key: string; result: Promise<unknown> };


    execute(capability: string, input: Readonly<Record<string, string>>, run: () => Promise<unknown>): Promise<unknown> {
        const key = JSON.stringify([capability, Object.entries(input).sort(([left], [right]) => left.localeCompare(right))]);
        if (this.call) {
            if (this.call.key !== key)
                throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

            return this.call.result;
        }

        const result = run();
        this.call = { key, result };

        return result;
    }
}
