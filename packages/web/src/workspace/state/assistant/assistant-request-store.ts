import { type AssistantMessage, type FactCheckClaimPreview } from "@skladno/shared";
import { type MutableRefObject } from "react";
import type { AssistantActivity } from "./assistant-activity.js";
import type { StreamBuffer, StreamedAssistantMessage } from "./assistant-streaming.js";
import type { ProposalState } from "./proposal-state.js";
import type { Setter } from "./setter.js";


export interface AssistantRequestStore {
    conversation: {
        translationLanguagesByArticle: Record<string, readonly string[]>;
        setTranslationLanguagesByArticle: Setter<Record<string, readonly string[]>>;
        messagesByArticle: Record<string, AssistantMessage[]>;
        setMessagesByArticle: Setter<Record<string, AssistantMessage[]>>;
        factCheckClaimsByArticle: Record<string, FactCheckClaimPreview[]>;
        setFactCheckClaimsByArticle: Setter<Record<string, FactCheckClaimPreview[]>>;
    },
    status: {
        stateByArticle: Record<string, ProposalState>;
        setStateByArticle: Setter<Record<string, ProposalState>>;
        messageByArticle: Record<string, string>;
        setMessageByArticle: Setter<Record<string, string>>;
        errorDetailsByArticle: Record<string, string>;
        setErrorDetailsByArticle: Setter<Record<string, string>>;
        aiConnectionUnavailableByArticle: Record<string, boolean>;
        setAiConnectionUnavailableByArticle: Setter<Record<string, boolean>>;
    },
    execution: {
        activeRequestIdByArticle: Record<string, string>;
        setActiveRequestIdByArticle: Setter<Record<string, string>>;
        controllers: MutableRefObject<Map<string, AbortController>>;
    },
    streaming: {
        activityByArticle: Record<string, AssistantActivity>;
        setActivityByArticle: Setter<Record<string, AssistantActivity>>;
        streamedMessagesByArticle: Record<string, StreamedAssistantMessage>;
        setStreamedMessagesByArticle: Setter<Record<string, StreamedAssistantMessage>>;
        streamBuffers: MutableRefObject<Record<string, StreamBuffer>>;
    },

}
