import { useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import { type AssistantMessage, type FactCheckClaimPreview } from "@skladno/shared";
import type { StreamBuffer, StreamedAssistantMessage } from "./assistant-streaming.js";
import type { AssistantActivity } from "./assistant-activity.js";

export type ProposalState = "idle" | "streaming" | "error";

export type Setter<T> = Dispatch<SetStateAction<T>>;


export interface AssistantRequestStore {
    translationLanguagesByArticle: Record<string, readonly string[]>;
    setTranslationLanguagesByArticle: Setter<Record<string, readonly string[]>>;
    messagesByArticle: Record<string, AssistantMessage[]>;
    setMessagesByArticle: Setter<Record<string, AssistantMessage[]>>;
    stateByArticle: Record<string, ProposalState>;
    setStateByArticle: Setter<Record<string, ProposalState>>;
    messageByArticle: Record<string, string>;
    setMessageByArticle: Setter<Record<string, string>>;
    errorDetailsByArticle: Record<string, string>;
    setErrorDetailsByArticle: Setter<Record<string, string>>;
    aiConnectionUnavailableByArticle: Record<string, boolean>;
    setAiConnectionUnavailableByArticle: Setter<Record<string, boolean>>;
    factCheckClaimsByArticle: Record<string, FactCheckClaimPreview[]>;
    setFactCheckClaimsByArticle: Setter<Record<string, FactCheckClaimPreview[]>>;
    activeRequestIdByArticle: Record<string, string>;
    setActiveRequestIdByArticle: Setter<Record<string, string>>;
    activityByArticle: Record<string, AssistantActivity>;
    setActivityByArticle: Setter<Record<string, AssistantActivity>>;
    streamedMessagesByArticle: Record<string, StreamedAssistantMessage>;
    setStreamedMessagesByArticle: Setter<Record<string, StreamedAssistantMessage>>;
    controllers: MutableRefObject<Map<string, AbortController>>;
    streamBuffers: MutableRefObject<Record<string, StreamBuffer>>;
}


export function useAssistantRequestStore(): AssistantRequestStore {
    const [translationLanguagesByArticle, setTranslationLanguagesByArticle] = useState<Record<string, readonly string[]>>({});
    const [messagesByArticle, setMessagesByArticle] = useState<Record<string, AssistantMessage[]>>({});
    const [stateByArticle, setStateByArticle] = useState<Record<string, ProposalState>>({});
    const [messageByArticle, setMessageByArticle] = useState<Record<string, string>>({});
    const [errorDetailsByArticle, setErrorDetailsByArticle] = useState<Record<string, string>>({});
    const [aiConnectionUnavailableByArticle, setAiConnectionUnavailableByArticle] = useState<Record<string, boolean>>({});
    const [factCheckClaimsByArticle, setFactCheckClaimsByArticle] = useState<Record<string, FactCheckClaimPreview[]>>({});
    const [activeRequestIdByArticle, setActiveRequestIdByArticle] = useState<Record<string, string>>({});
    const [activityByArticle, setActivityByArticle] = useState<Record<string, AssistantActivity>>({});
    const [streamedMessagesByArticle, setStreamedMessagesByArticle] = useState<Record<string, StreamedAssistantMessage>>({});
    const controllers = useRef(new Map<string, AbortController>());
    const streamBuffers = useRef<Record<string, StreamBuffer>>({});

    return {
        translationLanguagesByArticle,
        setTranslationLanguagesByArticle,
        messagesByArticle,
        setMessagesByArticle,
        stateByArticle,
        setStateByArticle,
        messageByArticle,
        setMessageByArticle,
        errorDetailsByArticle,
        setErrorDetailsByArticle,
        aiConnectionUnavailableByArticle,
        setAiConnectionUnavailableByArticle,
        factCheckClaimsByArticle,
        setFactCheckClaimsByArticle,
        activeRequestIdByArticle,
        setActiveRequestIdByArticle,
        activityByArticle,
        setActivityByArticle,
        streamedMessagesByArticle,
        setStreamedMessagesByArticle,
        controllers,
        streamBuffers,
    };
}
