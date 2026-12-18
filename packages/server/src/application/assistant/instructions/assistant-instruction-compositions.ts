import type { AssistantInstructionId, AssistantInstructionVariables } from "./assistant-instruction-registry.js";


export type AssistantInstructionCondition = "selection" | "article-unread" | "no-article";


type InstructionSection =
    | { kind: "asset"; id: AssistantInstructionId; when?: AssistantInstructionCondition }
    | { kind: "runtime"; id: "resolved-skill-instructions" };


interface InstructionComposition {
    version: number;
    sections: readonly InstructionSection[];
    separator?: string;
}


export const assistantInstructionCompositions = {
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


export type AssistantInstructionCompositionName = keyof typeof assistantInstructionCompositions;


export type AssistantInstructionCompositionInput =
    | {
        name: "routing";
        interfaceLocale: string;
        availableSkills: string;
        resolvedSkillInstructions: readonly string[];
        scope: "selection" | "article";
    }
    | { name: "chatReply"; scope: "selection" | "article" }
    | { name: "actionIntentVerification" }
    | { name: "replacementVerification" }
    | { name: "chatContext"; kind: "selection" | "article-unread" | "no-article" }
    | { name: "alternativeTitle" }
    | { name: "alternativeOpening" }
    | { name: "alternativeDiscussion" };


export type AssistantInstructionAssetVariables = {
    [Id in AssistantInstructionId]?: AssistantInstructionVariables<Id>;
};
