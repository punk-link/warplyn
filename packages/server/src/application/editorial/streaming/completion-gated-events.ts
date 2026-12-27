import type { EditorialEngineEvent } from "../engine/events/editorial-engine-event.js";
import { EDITORIAL_ENGINE_EVENT } from "../engine/events/editorial-engine-events.js";
import { ModelExecutionError } from "../../model-execution/errors/model-execution-error.js";
import { MODEL_EXECUTION_ERROR } from "../../model-execution/errors/model-execution-errors.js";


export async function* completionGatedEvents(events: AsyncIterable<EditorialEngineEvent>): AsyncIterable<EditorialEngineEvent> {
    let completion: EditorialEngineEvent | undefined;
    for await (const event of events) {
        if (completion)
            throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM, MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM);

        if (event.type === EDITORIAL_ENGINE_EVENT.COMPLETED)
            completion = event;
        else
            yield event;
    }

    if (completion)
        yield completion;
}
