import type { ModelStreamEvent } from "../events/model-stream-event.js";


export interface ModelStreamExecutor {
    stream(signal: AbortSignal): AsyncIterable<ModelStreamEvent>;
}
