import type { EditorialEngine } from "../../application/editorial/engine/editorial-engine.js";
import type { AssistantAgent } from "../../application/assistant/agent/assistant-agent.js";
import type { EditorialEngineEvent } from "../../application/editorial/engine/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../../application/editorial/engine/editorial-engine-request.js";


type CombinedFixtureEngine = EditorialEngine & AssistantAgent;


export class FixtureEngine implements CombinedFixtureEngine {
    readonly continuationScope = { connectionId: "connection-1", provider: "openai" as const, model: "gpt-5" };


    requests: EditorialEngineRequest[] = [];


    constructor(private readonly events: EditorialEngineEvent[]) { }


    async *stream(request: EditorialEngineRequest): AsyncIterable<EditorialEngineEvent> {
        this.requests.push(request);
        yield* this.events;
    }


    async *streamConversation(): AsyncIterable<EditorialEngineEvent> {
        yield* [];
    }
}
