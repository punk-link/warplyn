import type { EditorialEngineEvent } from "../../../src/application/editorial/engine/events/editorial-engine-event.js";


export async function* createEmptyConversationStream(): AsyncIterable<EditorialEngineEvent> {
    yield* [];
}
