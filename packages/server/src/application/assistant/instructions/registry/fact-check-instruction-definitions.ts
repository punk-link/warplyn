import type { AssistantInstructionToolId } from "./assistant-instruction-tool-id.js";


export const factCheckInstructionDefinitions = [
    {
        id: "fact-check.claim-extraction-user",
        file: "fact-check/requests.yaml",
        hashIdentity: "fact-check/claim-extraction-user.md",
        entry: { group: "templates", key: "claim-extraction-user" },
        variables: ["previousClaims", "article"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.native-research-user",
        file: "fact-check/requests.yaml",
        hashIdentity: "fact-check/research-user.md",
        entry: { group: "templates", key: "native-research-user" },
        variables: ["claim"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.openai-research-user",
        file: "fact-check/requests.yaml",
        hashIdentity: "fact-check/openai-research-user.md",
        entry: { group: "templates", key: "openai-research-user" },
        variables: ["claim"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.sourced-evidence-user",
        file: "fact-check/requests.yaml",
        hashIdentity: "fact-check/evidence-user.md",
        entry: { group: "templates", key: "sourced-evidence-user" },
        variables: ["researchEvidence"],
        applicableTools: [] satisfies readonly AssistantInstructionToolId[],
        compositionVersion: 1,
    },
    {
        id: "fact-check.openai-evidence-user",
        file: "fact-check/requests.yaml",
        hashIdentity: "fact-check/openai-evidence-user.md",
        entry: { group: "templates", key: "openai-evidence-user" },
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
