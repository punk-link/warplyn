import { type AssistantMessage, type FactCheckClaimPreview } from "@skladno/shared";
import { type MutableRefObject } from "react";
import type { AssistantActivity } from "../streaming/contracts/assistant-activity.js";
import type { StreamBuffer, StreamedAssistantMessage } from "../streaming/assistant-streaming.js";
import type { AssistantRequestStatus } from "./assistant-request-status.js";
import type { AssistantStateSetter } from "./assistant-state-setter.js";


export interface AssistantRequestStore {
    conversation: {
        translationLanguagesByArticle: Record<string, readonly string[]>;
        setTranslationLanguagesByArticle: AssistantStateSetter<Record<string, readonly string[]>>;
        messagesByArticle: Record<string, AssistantMessage[]>;
        setMessagesByArticle: AssistantStateSetter<Record<string, AssistantMessage[]>>;
        factCheckClaimsByArticle: Record<string, FactCheckClaimPreview[]>;
        setFactCheckClaimsByArticle: AssistantStateSetter<Record<string, FactCheckClaimPreview[]>>;
    },
    status: {
        stateByArticle: Record<string, AssistantRequestStatus>;
        setStateByArticle: AssistantStateSetter<Record<string, AssistantRequestStatus>>;
        messageByArticle: Record<string, string>;
        setMessageByArticle: AssistantStateSetter<Record<string, string>>;
        errorDetailsByArticle: Record<string, string>;
        setErrorDetailsByArticle: AssistantStateSetter<Record<string, string>>;
        aiConnectionUnavailableByArticle: Record<string, boolean>;
        setAiConnectionUnavailableByArticle: AssistantStateSetter<Record<string, boolean>>;
    },
    execution: {
        activeRequestIdByArticle: Record<string, string>;
        setActiveRequestIdByArticle: AssistantStateSetter<Record<string, string>>;
        controllers: MutableRefObject<Map<string, AbortController>>;
    },
    streaming: {
        activityByArticle: Record<string, AssistantActivity>;
        setActivityByArticle: AssistantStateSetter<Record<string, AssistantActivity>>;
        streamedMessagesByArticle: Record<string, StreamedAssistantMessage>;
        setStreamedMessagesByArticle: AssistantStateSetter<Record<string, StreamedAssistantMessage>>;
        streamBuffers: MutableRefObject<Record<string, StreamBuffer>>;
    },

}
