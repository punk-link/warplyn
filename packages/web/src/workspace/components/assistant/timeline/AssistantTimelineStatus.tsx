import type { GeneralSettings } from "@skladno/shared";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { ActivityIndicator, Banner, Button } from "../../../../ui/primitives.js";
import type { AssistantActivity } from "../../../state/assistant/streaming/contracts/assistant-activity.js";


interface TimelineStatusData {
    state: "idle" | "streaming" | "error";
    message: string;
    errorDetails?: string;
    activity?: AssistantActivity;
    generalSettings: GeneralSettings;
    elapsedDuration: string;
    hasUnavailableAiConnection?: boolean;
}


export function AssistantTimelineStatus(
    { data, actions, activityTrail }: {
        data: TimelineStatusData; actions: { openSettings?: () => void }; activityTrail?: ReactNode;
    }
) {
    const { state, message, errorDetails, activity, elapsedDuration, hasUnavailableAiConnection } = data;
    const { openSettings } = actions;
    const intl = useIntl();

    return <>
        {state === "streaming" && !(data.generalSettings.showExecutionProgress && activity) && (
            <div className="flex items-center gap-2 px-3 py-2 text-xs text-muted" role="status">
                <ActivityIndicator />
                <span>{intl.formatMessage({ id: "assistant.workingFor" }, { duration: elapsedDuration })}</span>
            </div>
        )}
        {activityTrail}
        {message && (
            <Banner tone="error" className="border-danger/35 bg-surface-raised text-ink" role="alert">
                <div>
                    <p>{message}</p>
                    {hasUnavailableAiConnection && openSettings ? (
                        <Button className="mt-2" variant="contextual" onClick={openSettings}>
                            {intl.formatMessage({ id: "assistant.openSettings" })}
                        </Button>
                    ) : null}
                    {errorDetails && (
                        <details className="mt-1 border-t border-border pt-1 text-xs leading-5 text-muted">
                            <summary className="flex min-h-9 cursor-pointer items-center hover:text-ink">
                                {intl.formatMessage({ id: "assistant.errorDetails" })}
                            </summary>
                            <p className="mb-1 whitespace-pre-wrap break-words font-mono text-[11px] leading-4">{errorDetails}</p>
                        </details>
                    )}
                </div>
            </Banner>
        )}
    </>;
}

