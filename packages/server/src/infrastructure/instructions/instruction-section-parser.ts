import { AssistantInstructionError } from "./assistant-instruction-error.js";


const sectionHeadingPattern = /^## ([a-z][a-z0-9.-]*)\n\n/gm;
const anySectionHeadingPattern = /^## /gm;


export function parseInstructionSections(content: string): ReadonlyMap<string, string> {
    const headings = [...content.matchAll(sectionHeadingPattern)];
    if (!headings.length || headings[0]!.index !== 0 || [...content.matchAll(anySectionHeadingPattern)].length !== headings.length)
        throw new AssistantInstructionError("invalid_registration");

    const sections = new Map<string, string>();
    for (const [index, heading] of headings.entries()) {
        const id = heading[1]!;
        const next = headings[index + 1];
        const body = content.slice(heading.index + heading[0].length, next?.index);
        const separator = next ? "\n\n" : "\n";
        if (sections.has(id) || !body.endsWith(separator) || !body.trim())
            throw new AssistantInstructionError("invalid_registration");

        sections.set(id, body.slice(0, -separator.length));
    }

    return sections;
}
