import type { AssistantInstructionToolId } from "./assistant-instruction-tool-id.js";


export const factCheckInstructionDefinitions = [
    {
        id: "fact-check.claim-extraction-user",
        file: "fact-check/claim-extraction-user.md",
        hashIdentity: "fact-check/claim-extraction-user.md",
        variables: ["previousClaims", "article"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.native-research-user",
        file: "fact-check/research-user.md",
        hashIdentity: "fact-check/research-user.md",
        variables: ["claim"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.openai-research-user",
        file: "fact-check/openai-research-user.md",
        hashIdentity: "fact-check/openai-research-user.md",
        variables: ["claim"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.sourced-evidence-user",
        file: "fact-check/evidence-user.md",
        hashIdentity: "fact-check/evidence-user.md",
        variables: ["researchEvidence"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.openai-evidence-user",
        file: "fact-check/openai-evidence-user.md",
        hashIdentity: "fact-check/openai-evidence-user.md",
        variables: ["researchEvidence"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.claim-matching-system",
        file: "fact-check/claim-matching-system.md",
        hashIdentity: "fact-check/claim-matching-system.md",
        variables: [],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
] as const;
