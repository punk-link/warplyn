import { useLayoutEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useScrollbarActivity } from "../../../ui/use-scrollbar-activity.js";
import { getSkillPresentation } from "../../../i18n/skill-presentation.js";
import { useIntl } from "react-intl";
import type { AssistantMessage, AssistantSkillSummary, FactCheckClaimPreview, GeneralSettings } from "@skladno/shared";
import { ActivityIndicator, Banner, Button, IconButton } from "../../../ui/primitives.js";
import { ChevronDownIcon } from "../../../ui/icons.js";
import { FactCheckClaims } from "./FactCheckClaims.js";
import { AssistantTimelineMessage } from "./AssistantTimelineMessage.js";
import { AssistantMarkdown } from "./AssistantMarkdown.js";
import type { StreamedAssistantMessage } from "../../state/assistant-messages-state.js";
import type { AssistantActivity } from "../../state/assistant-activity.js";
import { AssistantActivityTrail } from "./AssistantActivityTrail.js";


interface AssistantTimelineData {
    currentRevisionId?: string;
    hasProposal?: boolean;
    state: "idle" | "streaming" | "error";
    message: string;
    errorDetails?: string;
    activity?: AssistantActivity;
    factCheckClaims?: FactCheckClaimPreview[];
    activeRequestId?: string;
    collapsed: boolean;
    assistantMessages?: AssistantMessage[];
    streamedMessage?: StreamedAssistantMessage;
    generalSettings: GeneralSettings;
    elapsedDuration: string;
    hasUnavailableAiConnection?: boolean;
    authorSkills?: readonly AssistantSkillSummary[];
}


interface AssistantTimelineActions {
    openView?: (view: "proposal" | "fact-check" | "style-profile" | "translations") => void;
    openSkillFolder?: (requestId: string) => void;
    onRetry?: (requestId: string) => void;
    openSettings?: () => void;
    onCheckpoint?: (messageId: string) => void;
    applyEdit?: (messageId: string) => Promise<void>;
    setClaimSelected?: (claim: string, selected: boolean) => Promise<void>;
}


export function AssistantTimeline({ data, actions }: { data: AssistantTimelineData; actions: AssistantTimelineActions }) {
    const { state, factCheckClaims, collapsed, assistantMessages, streamedMessage, authorSkills = [] } = data;
    const intl = useIntl();
    const timeline = useRef<HTMLDivElement>(null);
    const showScrollbar = useScrollbarActivity();
    const followStream = useRef(true);
    const [atEnd, setAtEnd] = useState(true);
    const previousState = useRef(state);
    const previousCollapsed = useRef(collapsed);
    const messagesLoaded = useRef(assistantMessages !== undefined);
    const initialized = useRef(false);
    const greeting = assistantMessages?.find((item) => item.template === "greeting" || item.kind === "greeting");
    const lastMessage = assistantMessages?.at(-1);
    const skillByRequest = new Map(assistantMessages?.flatMap((item) => item.requestId && item.skillId ? [[item.requestId, item.skillId] as const] : []));
    if (streamedMessage?.requestId && streamedMessage.skillId)
        skillByRequest.set(streamedMessage.requestId, streamedMessage.skillId);

    const skillNames = new Map(authorSkills.map((skill) => [skill.reference.id, getSkillPresentation(skill, intl).name] as const));
    const completedFactCheck = state === "idle" ? findLatestCompletedFactCheck(assistantMessages) : undefined;
    const trailInResponse = state !== "streaming" && lastMessage?.role === "assistant" && lastMessage !== greeting;
    const activityTrail = data.generalSettings.showExecutionProgress && data.activity ? (
        <AssistantActivityTrail activity={data.activity} running={state === "streaming"} onToggle={() => {
            const element = timeline.current;
            if (element && followStream.current)
                element.scrollTop = element.scrollHeight;
        }} />
    ) : undefined;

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


    function handleChatKeyDown(event: KeyboardEvent<HTMLDivElement>) {
        if (event.target instanceof HTMLInputElement)
            return;

        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight" && event.key !== "Home" && event.key !== "End")
            return;

        const actions = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
        if (!actions.length)
            return;

        event.preventDefault();
        const index = actions.indexOf(document.activeElement as HTMLButtonElement);
        const positions: Record<string, number> = { Home: 0, End: actions.length - 1, ArrowRight: (index + 1) % actions.length, ArrowLeft: (index + actions.length - 1) % actions.length };
        const nextIndex = positions[event.key]!;

        actions[nextIndex]?.focus();
    }


    return <div data-focus-area="assistant-chat" onKeyDown={handleChatKeyDown} className="relative min-h-0 flex-1">
        <div
            ref={timeline}
            data-focus-area-entry
            tabIndex={0}
            onScroll={(event) => {
                trackScroll();
                showScrollbar(event);
            }}
            className="workspace-scroll h-full select-text cursor-default flex flex-col gap-2 overflow-y-auto px-4 py-4"
            aria-label={intl.formatMessage({ id: "assistant.response.conversation" })}
            aria-live="polite">
            <AssistantTimelineMessages
                data={data}
                actions={actions}
                activityTrail={trailInResponse ? activityTrail : undefined}
                greeting={greeting}
                lastMessage={lastMessage}
                completedFactCheck={completedFactCheck}
                skillByRequest={skillByRequest}
                skillNames={skillNames} />
            <AssistantTimelineStatus data={data} actions={actions} activityTrail={trailInResponse ? undefined : activityTrail} />
        </div>
        {!atEnd && (
            <IconButton
                className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-raised"
                variant="secondary"
                round
                label={intl.formatMessage({ id: "assistant.scrollToEnd" })}
                title={intl.formatMessage({ id: "assistant.scrollToEnd" })}
                onClick={scrollToEnd}>
                <ChevronDownIcon className="size-4" />
            </IconButton>
        )}
    </div>;
}


function findLatestCompletedFactCheck(messages: AssistantMessage[] | undefined): AssistantMessage | undefined {
    const items = messages ?? [];
    for (let index = items.length - 1; index >= 0; index -= 1) {
        const message = items[index];
        if (message.responseKind === "findings_prepared" || message.responseKind === "findings_partial")
            return message;
    }
}


function AssistantTimelineMessages(
    { data, actions, greeting, lastMessage, completedFactCheck, skillByRequest, skillNames, activityTrail }: {
        data: AssistantTimelineData;
        actions: AssistantTimelineActions;
        greeting: AssistantMessage | undefined;
        lastMessage: AssistantMessage | undefined;
        completedFactCheck: AssistantMessage | undefined;
        skillByRequest: Map<string, string>;
        skillNames: ReadonlyMap<string, string>;
        activityTrail?: ReactNode;
    }
) {
    const { assistantMessages, factCheckClaims, activeRequestId, state, streamedMessage, generalSettings } = data;
    const { openView, openSkillFolder, onRetry, onCheckpoint, applyEdit, setClaimSelected } = actions;
    const intl = useIntl();

    return <>
        {greeting && (
            <AssistantTimelineMessage
                message={greeting}
                generalSettings={generalSettings}
                skillByRequest={skillByRequest}
                skillNames={skillNames} />
        )}
        {assistantMessages?.filter((item) => item !== greeting).map(
            (item) => (
                <AssistantTimelineMessage
                    key={item.id}
                    trackRead
                    message={item}
                    earlierSuggestion={Boolean(data.currentRevisionId && item.baseRevisionId && item.baseRevisionId !== data.currentRevisionId)}
                    factCheckClaims={item === completedFactCheck ? factCheckClaims : undefined}
                    openView={data.hasProposal === false && item.responseKind === "proposal_prepared" ? undefined : openView}
                    openSkillFolder={openSkillFolder}
                    onRetry={item === lastMessage && !streamedMessage ? onRetry : undefined}
                    onCheckpoint={state === "streaming" ? undefined : onCheckpoint}
                    applyEdit={applyEdit}
                    generalSettings={generalSettings}
                    skillByRequest={skillByRequest}
                    skillNames={skillNames}>
                    {item === lastMessage ? activityTrail : undefined}
                </AssistantTimelineMessage>
            )
        )}
        <StreamedTimelineMessage
            message={streamedMessage}
            openView={openView}
            onRetry={onRetry}
            generalSettings={generalSettings}
            skillByRequest={skillByRequest} />
        {!assistantMessages?.length && <p className="text-sm leading-6 text-muted">{intl.formatMessage({ id: "assistant.intro" })}</p>}
        {factCheckClaims?.length && !completedFactCheck ? (
            <FactCheckClaims
                key={activeRequestId}
                claims={factCheckClaims}
                className="mr-6"
                onSelectionChange={state === "streaming" && activeRequestId ? setClaimSelected : undefined} />
        ) : null}
    </>;
}


function StreamedTimelineMessage({ message, openView, onRetry, generalSettings, skillByRequest }: Pick<AssistantTimelineActions, "openView" | "onRetry"> & { message: StreamedAssistantMessage | undefined; generalSettings: GeneralSettings; skillByRequest: Map<string, string> }) {
    const intl = useIntl();
    if (message?.responseKind)
        return <AssistantTimelineMessage
            message={{ id: message.id, articleId: message.articleId, role: "assistant", kind: "response", status: message.status, responseKind: message.responseKind, createdAt: message.createdAt, updatedAt: message.createdAt }}
            openView={openView}
            onRetry={onRetry}
            generalSettings={generalSettings}
            skillByRequest={skillByRequest} />;

    if (message?.blocks.length)
        return <article className="p-0">
            <p className="text-xs font-semibold text-muted">{intl.formatMessage({ id: "assistant.heading" })}</p>
            {message.blocks.map(
                (block, index) => (
                    <AssistantMarkdown key={`${message.id}-${index}`} content={block} />
                )
            )}
        </article>;

    return null;
}


function AssistantTimelineStatus(
    { data, actions, activityTrail }: {
        data: AssistantTimelineData; actions: AssistantTimelineActions; activityTrail?: ReactNode;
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
