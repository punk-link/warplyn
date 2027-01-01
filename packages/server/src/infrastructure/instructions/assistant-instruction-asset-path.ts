import { isAbsolute } from "node:path";


export function isSafeAssistantInstructionAssetName(value: string): boolean {
    if (isAbsolute(value) || value.includes("\\") || !(value.endsWith(".md") || value.endsWith(".yaml")))
        return false;

    const segments = value.split("/");
    return segments.every(
        (segment, index) => segment.length > 0 &&
        segment !== "." && segment !== ".." &&
        (index < segments.length - 1 || segment.endsWith(".md") || segment.endsWith(".yaml"))
    );
}
