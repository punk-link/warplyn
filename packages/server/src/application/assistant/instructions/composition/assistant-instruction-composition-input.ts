export type AssistantInstructionCompositionInput =
    | { name: "modelSystemRules" }
    | {
        name: "routing";
        interfaceLocale: string;
        availableSkills: string;
        resolvedSkillInstructions: readonly string[];
        scope: "selection" | "article";
    }
    | { name: "chatReply"; scope: "selection" | "article" }
    | { name: "actionIntentVerification" }
    | { name: "replacementVerification" }
    | { name: "chatContext"; kind: "selection" | "article-unread" | "no-article" }
    | { name: "alternativeTitle" }
    | { name: "alternativeOpening" }
    | { name: "alternativeDiscussion" };
