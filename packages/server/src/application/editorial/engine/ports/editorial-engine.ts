import type { EditorialEngineEvent } from "../editorial-engine-event.js";
import type { EditorialEngineRequest } from "../editorial-engine-request.js";


export interface EditorialEngine {
    readonly continuationScope?: { connectionId: string; provider: import("@skladno/shared").AiProvider; model: string };
    stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent>;
}
