import type { AssistantMessage, FactCheckClaimPreview, GeneralSettings } from "@skladno/shared";
import { useLayoutEffect, useRef, useState } from "react";
import type { AssistantActivity } from "../../../../state/assistant/streaming/contracts/assistant-activity.js";
import type { StreamedAssistantMessage } from "../../../../state/assistant/history/assistant-messages-state.js";


export function useTimelineScroll(
    data: {
        state: "idle" | "streaming" | "error";
        collapsed: boolean;
        assistantMessages?: AssistantMessage[];
        streamedMessage?: StreamedAssistantMessage;
        factCheckClaims?: FactCheckClaimPreview[];
        activity?: AssistantActivity;
        generalSettings: Pick<GeneralSettings, "showExecutionProgress">;
    }
) {
    const { state, collapsed, assistantMessages, streamedMessage, factCheckClaims } = data;
    const timeline = useRef<HTMLDivElement>(null);
    const followStream = useRef(true);
    const [atEnd, setAtEnd] = useState(true);
    const previousState = useRef(state);
    const previousCollapsed = useRef(collapsed);
    const messagesLoaded = useRef(assistantMessages !== undefined);
    const initialized = useRef(false);

    useLayoutEffect(
        () => {
            if (collapsed)
                return;

            const element = timeline.current;
            if (!element)
                return;

            const loadedPersistedMessages = !messagesLoaded.current && assistantMessages !== undefined;
            const shouldScroll = !initialized.current || loadedPersistedMessages || previousCollapsed.current || state === "streaming" && followStream.current;
            if (shouldScroll)
                element.scrollTop = element.scrollHeight;

            const completionNeedsScroll = previousState.current === "streaming" && state === "idle" && !element.contains(document.activeElement);

            previousState.current = state;
            previousCollapsed.current = collapsed;
            messagesLoaded.current = assistantMessages !== undefined;
            initialized.current = true;

            if (!loadedPersistedMessages && !completionNeedsScroll)
                return;

            window.requestAnimationFrame(
                () => {
                    window.requestAnimationFrame(
                        () => {
                            if (loadedPersistedMessages || !element.contains(document.activeElement))
                                element.scrollTop = element.scrollHeight;
                        }
                    );
                }
            );
        },
        [assistantMessages, collapsed, data.activity, data.generalSettings.showExecutionProgress, factCheckClaims, state, streamedMessage]
    );


    function trackScroll() {
        const element = timeline.current;
        if (!element)
            return;

        followStream.current = element.scrollHeight - element.scrollTop - element.clientHeight < 24;
        setAtEnd(followStream.current);
    }


    function scrollToEnd() {
        const element = timeline.current;
        if (!element)
            return;

        element.scrollTo({ top: element.scrollHeight, behavior: "smooth" });
        followStream.current = true;
        setAtEnd(true);
    }


    function followActivity() {
        const element = timeline.current;
        if (element && followStream.current)
            element.scrollTop = element.scrollHeight;
    }


    return { timeline, atEnd, trackScroll, scrollToEnd, followActivity };
}
