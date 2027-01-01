export type AssistantGuidance = string
    | { kind: "skill-execution"; instructions: string; execution: string }
    | { kind: "target-language"; language: string }
    | { kind: "edit-mode"; mode: "direct" | "review" };
