import type { EditorialEngine } from "../../engine/ports/editorial-engine.js";
import type { EditorialEngineEvent } from "../../engine/events/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../../engine/requests/editorial-engine-request.js";


export class TypographyLocalEngine implements EditorialEngine {
    async *stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        if (signal.aborted)
            return;

        yield { type: "completed", responseId: `local:${crypto.randomUUID()}`, text: request.article };
    }
}
