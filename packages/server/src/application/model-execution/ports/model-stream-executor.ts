import type { ModelStreamEvent } from "../model-stream-event.js";


export interface ModelStreamExecutor {
    stream(signal: AbortSignal): AsyncIterable<ModelStreamEvent>;
}
