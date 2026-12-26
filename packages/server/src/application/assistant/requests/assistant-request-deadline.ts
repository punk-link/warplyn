import { APPLICATION_ERROR, ASSISTANT_EVENT, HTTP_STATUS, type AssistantEvent } from "@skladno/shared";

import { ApplicationServiceError } from "../../errors/application-service-error.js";
import { normalizeGeneralSettings } from "../../settings/contracts/application-settings-normalizers.js";
import type { SettingsStore } from "../../settings/ports/settings-store.js";
import { getRequestTimeoutMs } from "../../request-timeout.js";


export function getAssistantRequestTimeoutMs(settings: SettingsStore): number | undefined {
    const timeout = normalizeGeneralSettings(settings.getSetting("application-general")?.value).assistantRequestTimeoutMinutes;
    return getRequestTimeoutMs(timeout);
}


export async function* streamWithAssistantDeadline(
    stream: (signal: AbortSignal) => AsyncIterable<AssistantEvent>,
    signal: AbortSignal,
    timeoutMs: number | undefined,
): AsyncIterable<AssistantEvent> {
    const deadline = new AbortController();
    const combined = AbortSignal.any([signal, deadline.signal]);
    const timer = timeoutMs === undefined
        ? undefined
        : setTimeout(() => deadline.abort(new ApplicationServiceError(APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT, HTTP_STATUS.BAD_REQUEST)), timeoutMs);
    const cancellation = observeAbort(combined);
    const iterator = stream(combined)[Symbol.asyncIterator]();

    try {
        combined.throwIfAborted();
        yield* streamUntilCompleted(
            iterator,
            combined,
            cancellation.aborted,
            () => {
                clearTimeout(timer);
                cancellation.dispose();
            }
        );
    } finally {
        clearTimeout(timer);

        cancellation.dispose();
        void iterator.return?.().catch(() => undefined);
    }
}


async function* streamUntilCompleted(
    iterator: AsyncIterator<AssistantEvent>,
    signal: AbortSignal,
    aborted: Promise<never>,
    onCompleted: () => void,
): AsyncIterable<AssistantEvent> {
    while (true) {
        const next = await Promise.race([iterator.next(), aborted]);
        signal.throwIfAborted();
        if (next.done)
            return;

        if (next.value.type === ASSISTANT_EVENT.COMPLETED) {
            onCompleted();
            yield next.value;
            return;
        }

        yield next.value;
    }
}


function observeAbort(signal: AbortSignal) {
    let onAbort: () => void = () => undefined;
    const aborted = new Promise<never>(
        (_resolve, reject) => {
            onAbort = () => reject(signal.reason);
            signal.addEventListener("abort", onAbort, { once: true });
        }
    );
    return { aborted, dispose: () => signal.removeEventListener("abort", onAbort) };
}
