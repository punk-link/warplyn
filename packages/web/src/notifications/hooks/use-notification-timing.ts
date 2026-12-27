import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import type { StoredNotification } from "../contracts/notification-state.js";
import type { NotificationPauseReason as PauseReason } from "../contracts/notification-pause-reason.js";


export function useNotificationTiming(setNotifications: Dispatch<SetStateAction<StoredNotification[]>>) {
    const [pauseReasons, setPauseReasons] = useState<Record<string, PauseReason[]>>({});

    const pauseReasonsRef = useRef<Record<string, PauseReason[]>>({});

    const timerStartedAt = useRef(new Map<string, number>());

    useEffect(
        () => {
            pauseReasonsRef.current = pauseReasons;
        },
        [pauseReasons]
    );

    const startTimer = useCallback(
        (id: string) => {
            timerStartedAt.current.set(id, Date.now());
        },
        []
    );

    const setPaused = useCallback(
        (id: string, reason: PauseReason, paused: boolean) => {
            const currentReasons = pauseReasonsRef.current[id] ?? [];
            const hasReason = currentReasons.includes(reason);

            if (paused === hasReason)
                return;

            if (paused && currentReasons.length === 0) {
                const startedAt = timerStartedAt.current.get(id);

                if (startedAt !== undefined) {
                    const elapsed = Date.now() - startedAt;
                    timerStartedAt.current.delete(id);
                    setNotifications(
                        (current) => current.map(
                            (notification) => notification.id === id && notification.remainingDurationMs !== null ? {
                                ...notification,
                                remainingDurationMs: Math.max(0, notification.remainingDurationMs - elapsed),
                            } : notification
                        )
                    );
                }
            }

            setPauseReasons(
                (current) => {
                    const reasons = current[id] ?? [];
                    const nextReasons = paused ? [...reasons, reason] : reasons.filter((item) => item !== reason);

                    return { ...current, [id]: nextReasons };
                }
            );
        },
        [setNotifications]
    );

    const stopTimer = useCallback((id: string) => timerStartedAt.current.delete(id), []);
    const clearTimers = useCallback(() => timerStartedAt.current.clear(), []);
    const resetPauses = useCallback(() => setPauseReasons({}), []);
    const forgetPauseReasons = useCallback(
        (id: string) => {
            setPauseReasons(
                (current) => {
                    if (!(id in current))
                        return current;

                    const next = { ...current };
                    delete next[id];

                    return next;
                }
            );
        },
        []
    );

    return { pauseReasons, startTimer, setPaused, stopTimer, clearTimers, resetPauses, forgetPauseReasons };
}

