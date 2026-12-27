import { failure } from "@skladno/shared";
import type { ApplicationResult } from "../../../errors/application-result.js";
import { applicationFailureError } from "../../../errors/unwrap-application-result.js";
import type { AssistantPreparationResult } from "./results/assistant-preparation-result.js";


export function preparationStep<T>(
    result: ApplicationResult<T>,
    code: Extract<AssistantPreparationResult, { ok: false }>["code"],
): AssistantPreparationResult<T> {
    if (result.ok)
        return result;

    if (result.code !== code)
        throw applicationFailureError(result);

    return failure({ code, ...(result.parameters ? { parameters: result.parameters } : {}) });
}

