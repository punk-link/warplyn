import { AssistantInstructionSource } from "./assistant-instruction-source.js";


interface SystemInstruction { role: "system"; content: string }


export function composeModelSystemRules(
    instructions: string | SystemInstruction | SystemInstruction[] | undefined,
    source = new AssistantInstructionSource(),
): SystemInstruction[] {
    const existing = typeof instructions === "string" ? [{ role: "system" as const, content: instructions }] : instructions;
    const messages = existing ? [...(Array.isArray(existing) ? existing : [existing])] : [];
    const content = source.renderComposition({ name: "modelSystemRules" }).text;
    const retained = messages.filter((message) => message.content !== content);
    const selectionPolicy = source.render("assistant.selection-context-policy", {}).text;
    const last = retained.at(-1);
    if (last?.content.endsWith(selectionPolicy)) {
        if (last.content.endsWith(`${content}\n\n${selectionPolicy}`))
            return retained;

        const prefix = last.content.slice(0, -selectionPolicy.length);
        return [...retained.slice(0, -1), { ...last, content: `${prefix}${content}\n\n${selectionPolicy}` }];
    }

    return [...retained, { role: "system", content }];
}
