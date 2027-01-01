import type { AssistantInstructionToolId } from "./assistant-instruction-tool-id.js";


export type InstructionAssetDefinition = {
    id: string;
    hashIdentity: string;
    variables: readonly string[];
    applicableTools: readonly AssistantInstructionToolId[];
    compositionVersion: number;
} & (
    | { file: `${string}.md`; entry?: never }
    | { file: `${string}.yaml`; entry: { group: "labels" | "fallbacks" | "templates" | "descriptions"; key: string } }
);
