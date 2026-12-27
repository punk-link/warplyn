import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";


export class AssistantToolProgressTracker {
    // ponytail: Foreground events queue in memory; add backpressure if long model streams make this measurable.
    private readonly queuedEvents: AssistantAgentEvent[] = [];


    private notify: () => void = () => undefined;


    push(event: AssistantAgentEvent): void {
        this.queuedEvents.push(event);
        this.notify();
    }


    async *stream(
        source: AsyncIterable<AssistantAgentEvent>,
        resolve: (event: AssistantAgentEvent) => AssistantAgentEvent | undefined
    ): AsyncIterable<AssistantAgentEvent> {
        let done = false;
        let failure: unknown;
        const produce = (async () => {
            try {
                for await (const event of source) {
                    const resolved = resolve(event);
                    if (resolved)
                        this.push(resolved);
                }
            } catch (error) {
                failure = error;
            } finally {
                done = true;
                this.notify();
            }
        })();

        while (!done || this.queuedEvents.length) {
            if (this.queuedEvents.length) {
                yield this.queuedEvents.shift()!;
                continue;
            }

            await new Promise<void>(
                (resolveWait) => {
                    this.notify = resolveWait;
                }
            );
        }

        await produce;
        if (failure)
            throw failure;
    }
}
