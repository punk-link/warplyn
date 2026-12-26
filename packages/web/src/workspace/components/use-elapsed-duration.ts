import { useEffect, useState } from "react";
import type { IntlShape } from "react-intl";


export function useElapsedDuration(state: "idle" | "streaming" | "error", intl: IntlShape) {
    const [elapsedSeconds, setElapsedSeconds] = useState(0);

    useEffect(
        () => {
            if (state !== "streaming") {
                setElapsedSeconds(0);
                return;
            }

            const startedAt = Date.now();
            const interval = window.setInterval(
                () => {
                    setElapsedSeconds(Math.floor((Date.now() - startedAt) / 1_000));
                },
                1_000
            );

            return () => window.clearInterval(interval);
        },
        [state]
    );

    const elapsedMinutes = Math.floor(elapsedSeconds / 60);

    return elapsedMinutes > 0
        ? intl.formatMessage({ id: "assistant.duration.minutesAndSeconds" }, { minutes: elapsedMinutes, seconds: elapsedSeconds % 60 })
        : intl.formatMessage({ id: "assistant.duration.seconds" }, { seconds: elapsedSeconds });
}
