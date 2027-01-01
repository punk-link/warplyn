import type { AssistantGuidance } from "../../application/assistant/agent/assistant-guidance.js";
import { AssistantInstructionSource } from "../instructions/assistant-instruction-source.js";


export function renderAssistantGuidance(guidance: AssistantGuidance, source = new AssistantInstructionSource()): string {
    if (typeof guidance === "string")
        return guidance;

    switch (guidance.kind) {
        case "skill-execution":
            return source.render("assistant.skill-execution", { instructions: guidance.instructions, execution: guidance.execution }).text;
        case "target-language":
            return source.render("assistant.target-language", { language: guidance.language }).text;
        case "edit-mode":
            return [
                source.render("assistant.edit-mode", { mode: guidance.mode }).text,
                source.render("assistant.edit-context", {}).text,
                ...(guidance.mode === "direct" ? [source.render("assistant.direct-edit", {}).text] : []),
            ].join("\n\n");
    }
}
