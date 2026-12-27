import { useTimelineScroll } from "./hooks/use-timeline-scroll.js";
import { AssistantTimelineStatus } from "./AssistantTimelineStatus.js";
import type { AssistantMessage, AssistantSkillSummary, FactCheckClaimPreview, GeneralSettings } from "@skladno/shared";
import { type KeyboardEvent, type ReactNode } from "react";
import { useIntl, type IntlShape } from "react-intl";
import { getSkillPresentation } from "../../../../i18n/skill-presentation.js";
import { ChevronDownIcon } from "../../../../ui/icons.js";
import { IconButton } from "../../../../ui/primitives.js";
import { useScrollbarActivity } from "../../../../ui/hooks/use-scrollbar-activity.js";
import type { AssistantActivity } from "../../../state/assistant/streaming/contracts/assistant-activity.js";
import type { StreamedAssistantMessage } from "../../../state/assistant/history/assistant-messages-state.js";
import { AssistantActivityTrail } from "./AssistantActivityTrail.js";
import { AssistantMarkdown } from "../messages/AssistantMarkdown.js";
import { AssistantTimelineMessage } from "./AssistantTimelineMessage.js";
import { FactCheckClaims } from "./FactCheckClaims.js";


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
    const { state } = data;
    const intl = useIntl();
    const showScrollbar = useScrollbarActivity();
    const { timeline, atEnd, trackScroll, scrollToEnd, followActivity } = useTimelineScroll(data);
    const { greeting, lastMessage, skillByRequest, skillNames, completedFactCheck, trailInResponse } = presentTimeline(data, intl);
    const activityTrail = data.generalSettings.showExecutionProgress && data.activity ? (
        <AssistantActivityTrail activity={data.activity} running={state === "streaming"} onToggle={followActivity} />    ) : undefined;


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
            <TimelineEndControl scrollToEnd={scrollToEnd} />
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


function StreamedTimelineMessage(
    {
        message,
        openView,
        onRetry,
        generalSettings,
        skillByRequest,
    }: Pick<AssistantTimelineActions, "openView" | "onRetry"> & {
        message: StreamedAssistantMessage | undefined;
        generalSettings: GeneralSettings;
        skillByRequest: Map<string, string>;
    }
) {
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


function presentTimeline(data: AssistantTimelineData, intl: IntlShape) {
    const { state, assistantMessages, streamedMessage, authorSkills = [] } = data;
    const greeting = assistantMessages?.find((item) => item.template === "greeting" || item.kind === "greeting");
    const lastMessage = assistantMessages?.at(-1);
    const skillByRequest = new Map(assistantMessages?.flatMap((item) => item.requestId && item.skillId ? [[item.requestId, item.skillId] as const] : []));
    if (streamedMessage?.requestId && streamedMessage.skillId)
        skillByRequest.set(streamedMessage.requestId, streamedMessage.skillId);

    const skillNames = new Map(authorSkills.map((skill) => [skill.reference.id, getSkillPresentation(skill, intl).name] as const));
    const completedFactCheck = state === "idle" ? findLatestCompletedFactCheck(assistantMessages) : undefined;
    const trailInResponse = state !== "streaming" && lastMessage?.role === "assistant" && lastMessage !== greeting;

    return { greeting, lastMessage, skillByRequest, skillNames, completedFactCheck, trailInResponse };
}


function TimelineEndControl({ scrollToEnd }: { scrollToEnd: () => void }) {
    const intl = useIntl();

    return <IconButton
        className="absolute bottom-3 left-1/2 -translate-x-1/2 shadow-raised"
        variant="secondary"
        round
        label={intl.formatMessage({ id: "assistant.scrollToEnd" })}
        title={intl.formatMessage({ id: "assistant.scrollToEnd" })}
        onClick={scrollToEnd}>
        <ChevronDownIcon className="size-4" />
    </IconButton>;
}
