import { type AssistantMessage, type FactCheckClaimPreview } from "@skladno/shared";
import { useRef, useState } from "react";
import type { AssistantActivity } from "../streaming/contracts/assistant-activity.js";
import type { AssistantRequestStore } from "./assistant-request-store.js";
import type { StreamBuffer, StreamedAssistantMessage } from "../streaming/assistant-streaming.js";
import type { AssistantRequestStatus } from "./assistant-request-status.js";


export function useAssistantRequestStore(): AssistantRequestStore {
    const conversation = useConversationStore();
    const status = useStatusStore();
    const execution = useExecutionStore();
    const streaming = useStreamingStore();

    return { conversation, status, execution, streaming };
}


export type { AssistantRequestStore } from "./assistant-request-store.js";
export type { AssistantRequestStatus } from "./assistant-request-status.js";
export type { AssistantStateSetter } from "./assistant-state-setter.js";


function useConversationStore(): AssistantRequestStore["conversation"] {
    const [translationLanguagesByArticle, setTranslationLanguagesByArticle] = useState<Record<string, readonly string[]>>({});
    const [messagesByArticle, setMessagesByArticle] = useState<Record<string, AssistantMessage[]>>({});
    const [factCheckClaimsByArticle, setFactCheckClaimsByArticle] = useState<Record<string, FactCheckClaimPreview[]>>({});

    return {
        translationLanguagesByArticle,
        setTranslationLanguagesByArticle,
        messagesByArticle,
        setMessagesByArticle,
        factCheckClaimsByArticle,
        setFactCheckClaimsByArticle,
    };
}


function useStatusStore(): AssistantRequestStore["status"] {
    const [stateByArticle, setStateByArticle] = useState<Record<string, AssistantRequestStatus>>({});
    const [messageByArticle, setMessageByArticle] = useState<Record<string, string>>({});
    const [errorDetailsByArticle, setErrorDetailsByArticle] = useState<Record<string, string>>({});
    const [aiConnectionUnavailableByArticle, setAiConnectionUnavailableByArticle] = useState<Record<string, boolean>>({});

    return {
        stateByArticle,
        setStateByArticle,
        messageByArticle,
        setMessageByArticle,
        errorDetailsByArticle,
        setErrorDetailsByArticle,
        aiConnectionUnavailableByArticle,
        setAiConnectionUnavailableByArticle,
    };
}


function useExecutionStore(): AssistantRequestStore["execution"] {
    const [activeRequestIdByArticle, setActiveRequestIdByArticle] = useState<Record<string, string>>({});
    const controllers = useRef(new Map<string, AbortController>());

    return {
        activeRequestIdByArticle,
        setActiveRequestIdByArticle,
        controllers,
    };
}


function useStreamingStore(): AssistantRequestStore["streaming"] {
    const [activityByArticle, setActivityByArticle] = useState<Record<string, AssistantActivity>>({});
    const [streamedMessagesByArticle, setStreamedMessagesByArticle] = useState<Record<string, StreamedAssistantMessage>>({});
    const streamBuffers = useRef<Record<string, StreamBuffer>>({});

    return {
        activityByArticle,
        setActivityByArticle,
        streamedMessagesByArticle,
        setStreamedMessagesByArticle,
        streamBuffers,
    };
}
