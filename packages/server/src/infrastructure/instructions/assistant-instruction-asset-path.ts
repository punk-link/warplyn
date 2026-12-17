import { isAbsolute } from "node:path";


export function isSafeAssistantInstructionAssetName(value: string): boolean {
    return !isAbsolute(value) && !value.includes("/") && !value.includes("\\") && value.endsWith(".md");
}
