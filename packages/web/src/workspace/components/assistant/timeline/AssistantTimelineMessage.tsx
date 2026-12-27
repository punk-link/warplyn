import type { AssistantMessagePresentation } from "../messages/contracts/assistant-message-presentation.js";
import { BUILT_IN_SKILL, type AssistantMessage, type FactCheckClaimPreview, type GeneralSettings } from "@skladno/shared";
import { useContext, type ReactNode } from "react";
import { useIntl } from "react-intl";
import { formatDateTime } from "../../../../i18n/formatting.js";
import { AssistantMessageMetadata } from "../messages/AssistantMessageMetadata.js";
import { AssistantAlternativesContext } from "../../../state/assistant/edits/assistant-alternatives-context.js";
import { useResponseVisibility } from "../../../state/assistant/history/hooks/use-response-visibility.js";
import { getSelectionPreview, responseMessages } from "../messages/assistant-messages.js";
import { AssistantAlternativeChoices } from "../messages/AssistantAlternativeChoices.js";
import { AssistantMarkdown } from "../messages/AssistantMarkdown.js";
import { AssistantMessageActions } from "../messages/AssistantMessageActions.js";
import { FactCheckClaims } from "./FactCheckClaims.js";


type AssistantView = NonNullable<AssistantMessagePresentation["view"]>;
type AssistantViewHandler = (view: AssistantView) => void;
type Intl = ReturnType<typeof useIntl>;


function getSkillLabel(skillId: string, skillNames: ReadonlyMap<string, string>): string {
    return skillNames.get(skillId) ?? skillId;
}


function getMessageLabel(message: AssistantMessage, skillId: string | undefined, intl: Intl, skillNames: ReadonlyMap<string, string>): string {
    if (message.responseKind === "proposal_prepared" && skillId === BUILT_IN_SKILL.TALKING_POINTS)
        return intl.formatMessage({ id: "assistant.response.talkingPointsProposal" });

    if (message.responseKind === "proposal_prepared" && skillId === BUILT_IN_SKILL.NARRATIVE_DRAFT)
        return intl.formatMessage({ id: "assistant.response.narrativeDraftProposal" });

    if (message.responseKind)
        return intl.formatMessage({ id: responseMessages[message.responseKind] }, skillId ? { skill: getSkillLabel(skillId, skillNames) } : {});

    if (skillId)
        return getSkillLabel(skillId, skillNames);

    return message.role === "author"
        ? intl.formatMessage({ id: "assistant.authorMessage" })
        : intl.formatMessage({ id: "assistant.heading" });
}


function resolveMessageContent(message: AssistantMessage, intl: Intl): string | undefined {
    switch (message.template) {
        case "greeting":
            return intl.formatMessage({ id: "assistant.greeting" });
        case "request_cancelled":
            return intl.formatMessage({ id: "assistant.requestCancelled" });
        case "request_failed":
            return intl.formatMessage({ id: "assistant.requestFailed" });
        case "profile_rebuilt":
            return intl.formatMessage({ id: "assistant.profileRebuilt" }, { count: Number(message.content) });
        case "edit_applied":
            return intl.formatMessage({ id: "assistant.response.editApplied" });
        default:
            return message.content;
    }
}


function getMessageView(responseKind: AssistantMessage["responseKind"]): AssistantView | undefined {
    switch (responseKind) {
        case "findings_prepared":
        case "findings_partial":
            return "fact-check";
        case "translation_proposal_prepared":
            return "translations";
        case "proposal_and_findings_prepared":
            return "style-profile";
        case "proposal_prepared":
            return "proposal";
        default:
            return undefined;
    }
}


function AuthorMessageContent(
    {
        visible,
        content,
        selectionText,
        skillOffset,
        skillId,
        targetLanguage,
        skillNames,
        intl,
    }: {
        visible: boolean;
        content: string;
        selectionText?: string;
        skillOffset?: number;
        skillId?: string;
        targetLanguage?: string;
        skillNames: ReadonlyMap<string, string>;
        intl: Intl;
    }
) {
    if (!visible || (!content && !selectionText && skillOffset === undefined))
        return null;

    return <p className="whitespace-pre-wrap text-sm leading-6 text-ink">
        {selectionText && (
            <span
                className={(("mx-1 inline-flex h-5 max-w-[calc(100%-0.5rem)] items-center align-baseline rounded-full border " +
                "border-border bg-surface-raised px-1.5 text-xs ") +
            "font-semibold text-muted")} aria-label={intl.formatMessage({ id: "assistant.articleSelection" })} title={selectionText}>
                <span className="max-w-48 truncate">{getSelectionPreview(selectionText)}</span>
            </span>
        )}
        {skillOffset === undefined ? content : <>{content.slice(0, skillOffset)}
            <span className={"mx-1 inline-flex h-5 items-center align-baseline rounded-full border border-brand/45 " +
                "bg-surface-raised px-1.5 text-xs font-semibold text-brand"}>{skillId && getSkillLabel(skillId, skillNames)}
            </span>
            {skillId === BUILT_IN_SKILL.TRANSLATION && targetLanguage && <>{intl.formatMessage({ id: "assistant.translationTarget" }, { language: targetLanguage })}{content.slice(skillOffset) && " "}</>}
            {content.slice(skillOffset)}
        </>}
    </p>;
}


function AssistantMessageContent(
    {
        message,
        visible,
        content,
        handoffOwnsContent,
    }: {
        message: AssistantMessage;
        visible: boolean;
        content: string;
        handoffOwnsContent: boolean;
    }
) {
    const alternatives = useContext(AssistantAlternativesContext);
    const review = alternatives?.reviews.find((candidate) => candidate.requestId === message.requestId);
    if (!visible || !content || handoffOwnsContent)
        return null;

    if (message.template || message.kind === "greeting" || message.kind === "status")
        return <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-ink">{content}</p>;

    if (review && alternatives?.workspace && message.status === "completed")
        return <AssistantAlternativeChoices key={message.requestId} review={review} workspace={alternatives.workspace} />;

    return <AssistantMarkdown content={content} />;
}


function getMessagePresentation(
    message: AssistantMessage,
    generalSettings: GeneralSettings,
    skillByRequest: ReadonlyMap<string, string>,
    skillNames: ReadonlyMap<string, string>,
    intl: Intl,
): AssistantMessagePresentation {
    const authorMessage = message.role === "author";
    const skillId = message.skillId ?? (message.requestId ? skillByRequest.get(message.requestId) : undefined);
    const content = resolveMessageContent(message, intl);
    const view = getMessageView(message.responseKind);

    return {
        authorMessage,
        skillId,
        label: getMessageLabel(message, skillId, intl, skillNames),
        messageContent: content ?? "",
        skillOffset: authorMessage && skillId ? Math.min(Math.max(message.skillOffset ?? 0, 0), content?.length ?? 0) : undefined,
        selectionText: authorMessage ? message.selectionText : undefined,
        view,
        handoffOwnsContent: !authorMessage && Boolean(view),
        dateTime: formatDateTime(message.createdAt, generalSettings.interfaceLocale, generalSettings.dateFormat, generalSettings.timeFormat, generalSettings.timeZone),
    };
}


export function AssistantTimelineMessage(
    { message,
        earlierSuggestion,
        factCheckClaims,
        openView,
        openSkillFolder,
        onRetry,
        onCheckpoint,
        applyEdit,
        generalSettings,
        skillByRequest,
        skillNames = new Map(),
        trackRead = false,
        children
    }: {
        message: AssistantMessage;
        earlierSuggestion?: boolean;
        factCheckClaims?: FactCheckClaimPreview[];
        openView?: AssistantViewHandler;
        openSkillFolder?: (requestId: string) => void;
        onRetry?: (requestId: string) => void;
        onCheckpoint?: (messageId: string) => void;
        applyEdit?: (messageId: string) => Promise<void>;
        generalSettings: GeneralSettings;
        skillByRequest: ReadonlyMap<string, string>;
        skillNames?: ReadonlyMap<string, string>;
        trackRead?: boolean;
        children?: ReactNode;
    }
) {
    const intl = useIntl();
    const presentation = getMessagePresentation(message, generalSettings, skillByRequest, skillNames, intl);
    const { authorMessage, skillId, label, view, dateTime } = presentation;

    const responseRef = useResponseVisibility(trackRead ? message : undefined);

    return <article ref={responseRef} className={authorMessage ? "group ml-6 mt-6" : "mt-2 p-0"} aria-label={authorMessage ? label : undefined}>
        <TimelineMessageBody
            message={message}
            presentation={presentation}
            skillNames={skillNames}
            factCheckClaims={factCheckClaims} />
        {children}
        <div className={authorMessage ? undefined : "mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 [&>div]:mt-0"}>
            <AssistantMessageMetadata
                compact={Boolean(children)}
                message={message}
                dateTime={dateTime}
                skillId={skillId}
                skillNames={skillNames}
                intl={intl}
                onCheckpoint={onCheckpoint} />
            <AssistantMessageActions
                message={message}
                skillId={skillId}
                earlierSuggestion={earlierSuggestion}
                view={view}
                openView={openView}
                openSkillFolder={openSkillFolder}
                onRetry={onRetry}
                applyEdit={applyEdit}
                intl={intl} />
        </div>
    </article>;
}


function TimelineMessageBody(
    {
        message,
        presentation,
        skillNames,
        factCheckClaims,
    }: {
        message: AssistantMessage;
        presentation: ReturnType<typeof getMessagePresentation>;
        skillNames: ReadonlyMap<string, string>;
        factCheckClaims?: FactCheckClaimPreview[];
    }
) {
    const intl = useIntl();
    const { authorMessage, label, messageContent, selectionText, skillOffset, skillId, handoffOwnsContent } = presentation;
    if (!authorMessage && message.appliedEdit)
        return null;

    return <div className={authorMessage ? "rounded-panel border border-brand/45 bg-brand-soft p-2" : undefined}>
        {!authorMessage && <p className="text-xs font-semibold text-muted">{label}</p>}
        <AuthorMessageContent
            visible={authorMessage}
            content={messageContent}
            selectionText={selectionText}
            skillOffset={skillOffset}
            skillId={skillId}
            targetLanguage={message.targetLanguage}
            skillNames={skillNames}
            intl={intl} />
        <AssistantMessageContent
            message={message}
            visible={!authorMessage}
            content={messageContent}
            handoffOwnsContent={handoffOwnsContent} />
        {!handoffOwnsContent && message.editCandidate?.target === "selection" && (
            <div className="mt-2 text-xs text-muted">
                {intl.formatMessage({ id: "assistant.editOriginal" })}
                <pre className="max-h-32 overflow-auto whitespace-pre-wrap text-sm text-ink">{message.editCandidate.original}</pre>
            </div>
        )}
        {!handoffOwnsContent && message.editCandidate && (
            <div className="mt-2 text-xs text-muted">
                {intl.formatMessage({ id: "assistant.editReplacement" })}
                <pre className="max-h-52 overflow-auto whitespace-pre-wrap rounded-control border border-border bg-surface-raised p-2 text-sm text-ink">
                    {message.editCandidate.replacement}
                </pre>
            </div>
        )}
        {factCheckClaims?.length ? <FactCheckClaims claims={factCheckClaims} embedded className="mt-3" /> : null}
    </div>;
}
