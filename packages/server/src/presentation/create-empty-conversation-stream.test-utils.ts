import type { EditorialEngineEvent } from "../application/editorial/engine/editorial-engine-event.js";


export async function* createEmptyConversationStream(): AsyncIterable<EditorialEngineEvent> {
    yield* [];
}
