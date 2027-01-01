import type { AssistantAuthorizedAction } from "@skladno/shared";


export interface AssistantActionIntentVerifier {
    verifyCapability?(
        message: string,
        capability: string,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal,
        history?: readonly { role: "author" | "assistant"; content: string }[],
        identity?: { skillId: string; name: string },
    ): Promise<boolean>;
    verify(
        message: string,
        capability: AssistantAuthorizedAction,
        input: Readonly<Record<string, string>>,
        signal: AbortSignal,
        history?: readonly { role: "author" | "assistant"; content: string }[]
    ): Promise<boolean>;
    verifyReplacement?(message: string, source: string, replacement: string, target: "selection" | "article", signal: AbortSignal): Promise<boolean>;
}
