import type { AssistantInstructionCondition } from "./assistant-instruction-condition.js";
import type { AssistantInstructionId } from "../registry/assistant-instruction-id.js";


type InstructionSection =
    | { kind: "asset"; id: AssistantInstructionId; when?: AssistantInstructionCondition }
    | { kind: "runtime"; id: "resolved-skill-instructions" };


interface InstructionComposition {
    version: number;
    sections: readonly InstructionSection[];
    separator?: string;
}


export const assistantInstructionCompositions = {
    modelSystemRules: {
        version: 1,
        sections: [
            { kind: "asset", id: "assistant.source-authority" },
            { kind: "asset", id: "assistant.writing-fidelity" },
        ],
    },
    routing: {
        version: 1,
        sections: [
            { kind: "asset", id: "assistant.routing" },
            { kind: "runtime", id: "resolved-skill-instructions" },
            { kind: "asset", id: "assistant.selection-context-policy", when: "selection" },
        ],
    },
    chatReply: {
        version: 1,
        sections: [
            { kind: "asset", id: "assistant.chat.reply" },
            { kind: "asset", id: "assistant.selection-context-policy", when: "selection" },
        ],
    },
    actionIntentVerification: {
        version: 1,
        sections: [
            { kind: "asset", id: "assistant.action-intent" },
        ],
    },
    replacementVerification: {
        version: 1,
        sections: [
            { kind: "asset", id: "assistant.replacement-intent" },
        ],
    },
    chatContext: {
        version: 1,
        sections: [
            { kind: "asset", id: "assistant.chat.selection-context", when: "selection" },
            { kind: "asset", id: "assistant.chat.article-unread", when: "article-unread" },
            { kind: "asset", id: "assistant.chat.no-article", when: "no-article" },
        ],
    },
    alternativeTitle: {
        version: 1,
        separator: " ",
        sections: [
            { kind: "asset", id: "supporting.alternative-title" },
            { kind: "asset", id: "supporting.alternative-common" },
        ],
    },
    alternativeOpening: {
        version: 1,
        separator: " ",
        sections: [
            { kind: "asset", id: "supporting.alternative-opening" },
            { kind: "asset", id: "supporting.alternative-common" },
        ],
    },
    alternativeDiscussion: {
        version: 1,
        separator: " ",
        sections: [
            { kind: "asset", id: "supporting.alternative-discussion" },
            { kind: "asset", id: "supporting.alternative-common" },
        ],
    },
} as const satisfies Record<string, InstructionComposition>;
