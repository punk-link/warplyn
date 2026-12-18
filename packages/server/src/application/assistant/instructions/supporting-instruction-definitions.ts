import type { AssistantInstructionToolId } from "./assistant-instruction-tool-id.js";


export const supportingInstructionDefinitions = [
    {
        id: "supporting.alternative-common",
        file: "supporting/alternative-common.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "supporting.alternative-title",
        file: "supporting/alternative-title.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "supporting.alternative-opening",
        file: "supporting/alternative-opening.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "supporting.alternative-discussion",
        file: "supporting/alternative-discussion.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "supporting.generated-title",
        file: "supporting/generated-title.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "supporting.revision-description",
        file: "supporting/revision-description.md",
        variables: ["interfaceLocale", "removed", "added"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "supporting.proposal-summary",
        file: "supporting/proposal-summary.md",
        variables: ["interfaceLocale", "changes"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
] as const;
