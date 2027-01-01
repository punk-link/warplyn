export function getAssistantEditModeInstructions(mode: "direct" | "review" = "review") {
    return [{ kind: "edit-mode" as const, mode }];
}
