import { APPLICATION_ERROR, HTTP_STATUS } from "@skladno/shared";

import { ApplicationServiceError } from "../errors/application-service-error.js";


export async function* streamWithRequestDeadline<Event>(
    stream: (signal: AbortSignal) => AsyncIterable<Event>,
    signal: AbortSignal,
    timeoutMs: number | undefined,
): AsyncIterable<Event> {
    const deadline = new AbortController();
    const combined = timeoutMs === undefined ? signal : AbortSignal.any([signal, deadline.signal]);
    const timer = timeoutMs === undefined
        ? undefined
        : setTimeout(() => deadline.abort(new ApplicationServiceError(APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT, HTTP_STATUS.BAD_REQUEST)), timeoutMs);
    let onAbort: () => void = () => undefined;
    const aborted = new Promise<never>(
        (_resolve, reject) => {
            onAbort = () => reject(combined.reason);
            combined.addEventListener("abort", onAbort, { once: true });
        }
    );
    let iterator: AsyncIterator<Event> | undefined;

    try {
        combined.throwIfAborted();
        iterator = stream(combined)[Symbol.asyncIterator]();
        while (true) {
            const next = await readNext(iterator, aborted, combined);
            if (next.done)
                return;

            yield next.value;
        }
    } finally {
        clearTimeout(timer);
        combined.removeEventListener("abort", onAbort);
        void iterator?.return?.().catch(() => undefined);
    }
}


async function readNext<Event>(iterator: AsyncIterator<Event>, aborted: Promise<never>, signal: AbortSignal): Promise<IteratorResult<Event>> {
    try {
        const next = await Promise.race([iterator.next(), aborted]);
        signal.throwIfAborted();
        return next;
    } catch (error) {
        signal.throwIfAborted();
        throw error;
    }
}
