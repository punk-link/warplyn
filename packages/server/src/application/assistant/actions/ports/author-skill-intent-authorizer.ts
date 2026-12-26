import type { AssistantAuthorizedAction } from "@skladno/shared";

export type AuthorSkillIntentAuthorizer = (
    message: string,
    action: AssistantAuthorizedAction,
    input: Readonly<Record<string, string>>,
    signal: AbortSignal,
) => Promise<boolean>;
