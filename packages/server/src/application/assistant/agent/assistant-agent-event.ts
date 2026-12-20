import type { FactCheck, FactCheckClaimPreview, StyleReview, TranslationMetadata } from "@skladno/shared";

import { ASSISTANT_AGENT_EVENT } from "./assistant-agent-events.js";


export type AssistantAgentEvent =
    | {
        type: typeof ASSISTANT_AGENT_EVENT.TEXT_DELTA;
        delta: string
    }
    | {
        type: typeof ASSISTANT_AGENT_EVENT.TOOL_STATUS;
        tool: string;
        status: "started" | "completed";
        claims?: FactCheckClaimPreview[]
    }
    | {
        type: typeof ASSISTANT_AGENT_EVENT.FACT_CHECK_PROGRESS;
        factCheck: FactCheck;
    }
    | {
        type: typeof ASSISTANT_AGENT_EVENT.COMPLETED;
        responseId: string;
        continuationToken?: string;
        alternatives?: import("@skladno/shared").ArticleAlternativeReview;
        text: string;
        styleReview?: StyleReview;
        factCheck?: FactCheck;
        translation?: TranslationMetadata;
        editorialArtifactId?: string
    };
