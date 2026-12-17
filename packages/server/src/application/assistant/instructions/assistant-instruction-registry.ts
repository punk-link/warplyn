import { EDITORIAL_CAPABILITY } from "../capabilities/editorial-capability-id.js";
import type { EditorialCapabilityId } from "../capabilities/editorial-capability-id.js";


type AssistantInstructionToolId = EditorialCapabilityId | "find_capabilities" | "load_skill" | "read_selection";


const routingTools = [
    "find_capabilities",
    "load_skill",
    "read_selection",
    EDITORIAL_CAPABILITY.GENERATE_ALTERNATIVES,
    EDITORIAL_CAPABILITY.INSPECT_TRANSLATIONS,
    EDITORIAL_CAPABILITY.REJECT_TRANSLATION,
    EDITORIAL_CAPABILITY.INSPECT_LINKED_ARTICLES,
    EDITORIAL_CAPABILITY.INSPECT_ARTICLE,
] as const satisfies readonly AssistantInstructionToolId[];


export const assistantInstructionRegistry = [
    {
        id: "assistant.routing",
        file: "assistant-routing.md",
        variables: ["interfaceLocale", "availableSkills"],
        applicableTools: routingTools,
        compositionVersion: 1,
    },
    {
        id: "assistant.chat.selection-context",
        file: "assistant-chat-selection-context.md",
        variables: [],
        applicableTools: ["read_selection"] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "assistant.chat.article-unread",
        file: "assistant-chat-article-unread.md",
        variables: [],
        applicableTools: [EDITORIAL_CAPABILITY.INSPECT_ARTICLE] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "assistant.chat.no-article",
        file: "assistant-chat-no-article.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "assistant.chat.reply",
        file: "assistant-chat-reply.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "assistant.action-intent",
        file: "assistant-action-intent.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "assistant.replacement-intent",
        file: "assistant-replacement-intent.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "assistant.selection-context-policy",
        file: "selection-context-policy.md",
        variables: [],
        applicableTools: ["read_selection"] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
] as const;


export type AssistantInstructionId = typeof assistantInstructionRegistry[number]["id"];


type RegistryEntry<Id extends AssistantInstructionId> = Extract<typeof assistantInstructionRegistry[number], { id: Id }>;


export type AssistantInstructionVariables<Id extends AssistantInstructionId> = Record<RegistryEntry<Id>["variables"][number], string>;
