import { join } from "node:path";


export function getAssistantInstructionRoot({ packaged, appPath, resourcesPath }: { packaged: boolean; appPath: string; resourcesPath: string }): string {
    return packaged
        ? join(resourcesPath, "instructions")
        : join(appPath, "..", "server", "src", "application", "assistant", "instructions");
}
