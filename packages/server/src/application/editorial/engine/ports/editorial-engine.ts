import type { EditorialEngineEvent } from "../events/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../requests/editorial-engine-request.js";


export interface EditorialEngine {
    readonly continuationScope?: { connectionId: string; provider: import("@skladno/shared").AiProvider; model: string };
    stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent>;
}
