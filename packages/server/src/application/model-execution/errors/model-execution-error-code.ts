import { MODEL_EXECUTION_ERROR } from "./model-execution-errors.js";


export type ModelExecutionErrorCode = typeof MODEL_EXECUTION_ERROR[keyof typeof MODEL_EXECUTION_ERROR];
