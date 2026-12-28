import type { AssistantMessage } from "@skladno/shared";
import type { IntlShape } from "react-intl";
import { StatusIcon, UndoIcon } from "../../../../ui/icons.js";
import { IconButton } from "../../../../ui/primitives.js";


export function AssistantMessageMetadata(
    { message, dateTime, skillId, skillNames, intl, onCheckpoint, compact }: {
        message: AssistantMessage;
        dateTime: string;
        skillId: string | undefined;
        skillNames: ReadonlyMap<string, string>;
        intl: IntlShape;
        onCheckpoint?: (messageId: string) => void;
        compact?: boolean;
    }
) {
    if (message.role === "author")
        return <div className={("pointer-events-none mt-2 flex flex-wrap items-center justify-end gap-2 opacity-0 " +
            "transition-opacity group-hover:pointer-events-auto " +
            "group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100")}>
            <time dateTime={message.createdAt} className="text-xs text-muted">{dateTime}</time>
            {message.requestId && (
                <IconButton
                    className="!size-6"
                    variant="secondary"
                    label={intl.formatMessage({ id: "assistant.checkpoint.accessible" }, { time: dateTime })}
                    title={intl.formatMessage({ id: "assistant.checkpoint.action" })}
                    onClick={() => onCheckpoint?.(message.id)}>
                    <UndoIcon className="size-3" />
                </IconButton>
            )}
        </div>;

    const statusLabel = getStatusLabel(message.status, intl);
    const { label: skillUsedLabel, title: skillTitle } = skillMetadata(skillId, skillNames, intl);

    if (message.status === "completed")
        return <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
            <time dateTime={message.createdAt}>{dateTime}</time>
            {message.appliedEdit && <span role="status">{intl.formatMessage({ id: "assistant.appliedEdit" })}</span>}
            {skillUsedLabel && <span title={skillTitle}>{skillUsedLabel}</span>}
        </div>;

    return <div className={`${compact ? "mt-0" : "mt-2"} flex items-center gap-2`}>
        <p className="flex min-w-0 flex-wrap items-center gap-1 text-xs text-muted">
            <time dateTime={message.createdAt}>{dateTime}</time>
            <span aria-hidden="true">·</span>
            <StatusIcon className="size-3 translate-y-px" tone={getStatusTone(message.status)} />
            <span>{statusLabel}</span>
            {skillUsedLabel && <span className="before:mr-1 before:content-['·']" title={skillTitle}>{skillUsedLabel}</span>}
        </p>
    </div>;
}


function skillMetadata(skillId: string | undefined, skillNames: ReadonlyMap<string, string>, intl: IntlShape) {
    return {
        label: skillId ? intl.formatMessage({ id: "assistant.skillUsed" }) : undefined,
        title: skillId ? (skillNames.get(skillId) ?? skillId) : undefined,
    };
}


function getStatusLabel(status: AssistantMessage["status"], intl: IntlShape): string {
    switch (status) {
        case "failed":
            return intl.formatMessage({ id: "assistant.status.failed" });
        case "cancelled":
            return intl.formatMessage({ id: "assistant.status.cancelled" });
        case "pending":
            return intl.formatMessage({ id: "assistant.status.pending" });
        case "rejected":
            return intl.formatMessage({ id: "assistant.status.rejected" });
        default:
            return intl.formatMessage({ id: "assistant.status.completed" });
    }
}


function getStatusTone(status: AssistantMessage["status"]): "warning" | "info" | "success" {
    if (status === "failed" || status === "cancelled" || status === "rejected")
        return "warning";

    if (status === "pending")
        return "info";

    return "success";
}

