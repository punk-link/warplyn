import { useNotificationTiming } from "./hooks/use-notification-timing.js";
import type { NotificationPauseReason as PauseReason } from "./contracts/notification-pause-reason.js";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useIntl, type IntlShape } from "react-intl";
import { ApplicationClientError, NULL_CHARACTER } from "@skladno/shared";
import { getErrorMessageId } from "../i18n/errors.js";
import { NotificationViewport } from "./NotificationViewport.js";
import { MAX_VISIBLE_NOTIFICATIONS } from "./notification-limit.js";
import { getNotificationDuration } from "./notification-duration.js";
import type { StoredNotification } from "./contracts/notification-state.js";
import type { Notifications } from "./contracts/notifications.js";

type NotificationInput = Parameters<Notifications["notify"]>[0];
type NotifyErrorOptions = NonNullable<Parameters<Notifications["notifyError"]>[1]>;


const NotificationsContext = createContext<Notifications | undefined>(undefined);


function NotificationTimer(
    { notification, paused, dismiss, start }: {
        notification: StoredNotification;
        paused: boolean;
        dismiss: (id: string) => void; start: (id: string) => void
    }
) {
    useEffect(
        () => {
            if (notification.remainingDurationMs === null || paused)
                return;

            start(notification.id);
            const timer = window.setTimeout(() => dismiss(notification.id), notification.remainingDurationMs);

            return () => window.clearTimeout(timer);
        },
        [dismiss, notification.id, notification.remainingDurationMs, paused, start]
    );

    return null;
}


type SetPaused = (id: string, reason: PauseReason, paused: boolean) => void;


function useNotificationState(intl: IntlShape) {
    const [notifications, setNotifications] = useState<StoredNotification[]>([]);
    const timing = useNotificationTiming(setNotifications);
    const { stopTimer, forgetPauseReasons, clearTimers, resetPauses } = timing;
    const { pauseReasons, setPaused, startTimer } = timing;


    const errorNotificationIds = useRef(new Map<string, string>());
    const actionIds = useRef(new WeakMap<() => void, number>());
    const nextId = useRef(0);
    const nextActionId = useRef(0);


    const dismiss = useCallback(
        (id: string) => {
            stopTimer(id);
            for (const [key, notificationId] of errorNotificationIds.current)
                if (notificationId === id)
                    errorNotificationIds.current.delete(key);

            setNotifications((current) => current.filter((notification) => notification.id !== id));
            forgetPauseReasons(id);
        },
        [stopTimer, forgetPauseReasons]
    );

    const dismissAll = useCallback(
        () => {
            clearTimers();
            errorNotificationIds.current.clear();
            setNotifications([]);
            resetPauses();
        },
        [clearTimers, resetPauses]
    );


    const notify = useCallback(
        (input: NotificationInput) => {
            const id = `notification-${nextId.current++}`;
            const notification: StoredNotification = {
                id,
                tone: input.tone,
                title: input.title,
                message: input.message,
                action: input.action,
                remainingDurationMs: getNotificationDuration(input.tone, input.durationMs),
            };

            setNotifications((current) => [...current, notification]);

            return { id, dismiss: () => dismiss(id) };
        },
        [dismiss]
    );

    const notifyError = useCallback(
        (error: unknown, options: NotifyErrorOptions = {}) => {
            const title = options.title ?? intl.formatMessage({ id: "notifications.errorTitle" });
            const message = error instanceof ApplicationClientError
                ? intl.formatMessage({ id: getErrorMessageId(error.code) }, error.parameters)
                : options.fallbackMessage ?? intl.formatMessage({ id: "errors.generic" });
            let actionId = "";
            if (options.action) {
                const existingActionId = actionIds.current.get(options.action.onAction);
                const resolvedActionId = existingActionId ?? nextActionId.current++;
                actionIds.current.set(options.action.onAction, resolvedActionId);
                actionId = `${options.action.label}${NULL_CHARACTER}${resolvedActionId}`;
            }

            const key = `${title}${NULL_CHARACTER}${message}${NULL_CHARACTER}${actionId}`;
            const existingId = errorNotificationIds.current.get(key);

            if (existingId)
                return { id: existingId, dismiss: () => dismiss(existingId) };

            const notification = notify({ tone: "error", title, message, action: options.action });
            errorNotificationIds.current.set(key, notification.id);

            return notification;
        },
        [dismiss, intl, notify]
    );


    return { notifications, pauseReasons, dismiss, dismissAll, notify, notifyError, setPaused, startTimer };
}


function useDocumentVisibilityPause(notifications: StoredNotification[], setPaused: SetPaused) {
    const notificationsRef = useRef<StoredNotification[]>(notifications);

    useEffect(
        () => {
            notificationsRef.current = notifications;
        },
        [notifications]
    );

    useEffect(
        () => {
            function updateDocumentPause() {
                notificationsRef.current.slice(0, MAX_VISIBLE_NOTIFICATIONS).forEach((notification) => setPaused(notification.id, "document", document.hidden));
            }


            document.addEventListener("visibilitychange", updateDocumentPause);
            updateDocumentPause();

            return () => document.removeEventListener("visibilitychange", updateDocumentPause);
        },
        [setPaused]
    );
}


export function NotificationProvider({ children }: { children: ReactNode }) {
    const intl = useIntl();
    const { notifications, pauseReasons, dismiss, dismissAll, notify, notifyError, setPaused, startTimer } = useNotificationState(intl);
    useDocumentVisibilityPause(notifications, setPaused);

    const value = useMemo<Notifications>(() => ({ notify, notifyError, dismiss, dismissAll }), [dismiss, dismissAll, notify, notifyError]);
    const visibleNotifications = notifications.slice(0, MAX_VISIBLE_NOTIFICATIONS);

    return <NotificationsContext.Provider value={value}>
        {children}
        {visibleNotifications.map(
            (notification) => (
                <NotificationTimer
                    key={notification.id}
                    notification={notification}
                    paused={(pauseReasons[notification.id]?.length ?? 0) > 0}
                    dismiss={dismiss}
                    start={startTimer} />
            )
        )}
        <NotificationViewport
            notifications={[...visibleNotifications].reverse()}
            label={intl.formatMessage({ id: "notifications.viewport" })}
            dismissLabel={(title) => intl.formatMessage({ id: "notifications.dismiss" }, { title })}
            dismiss={dismiss}
            pause={(id, reason) => setPaused(id, reason, true)}
            resume={(id, reason) => setPaused(id, reason, false)} />
    </NotificationsContext.Provider>;
}


export function useNotifications(): Notifications {
    const notifications = useContext(NotificationsContext);

    if (!notifications)
        throw new Error("useNotifications must be used within a NotificationProvider.");

    return notifications;
}
