import { parseAllDocuments, visit, isAlias } from "yaml";
import { z } from "zod";

import { AssistantInstructionError } from "./assistant-instruction-error.js";


interface RegisteredYamlEntry {
    id: string;
    entry: { group: string; key: string };
}


export function parseInstructionYaml(content: string, definitions: readonly RegisteredYamlEntry[]): ReadonlyMap<string, string> {
    try {
        const documents = parseAllDocuments(content, { uniqueKeys: true, strict: true });
        const document = documents[0];
        if (documents.length !== 1 || !document || document.errors.length || document.warnings.length)
            throw new AssistantInstructionError("invalid_registration");

        visit(
            document,
            (_key, node) => {
                if (node && typeof node === "object" && (isAlias(node) || "anchor" in node && node.anchor || "tag" in node && node.tag))
                    throw new AssistantInstructionError("invalid_registration");
            }
        );
        const value = createDocumentSchema(definitions).parse(document.toJS({ maxAliasCount: 0 }));
        const entries = new Map<string, string>();
        for (const definition of definitions) {
            const group = value[definition.entry.group] as Record<string, string>;
            entries.set(definition.id, group[definition.entry.key]!);
        }

        return entries;
    } catch {
        throw new AssistantInstructionError("invalid_registration");
    }
}


function createDocumentSchema(definitions: readonly RegisteredYamlEntry[]) {
    const groups = new Map<string, Record<string, z.ZodString>>();
    for (const { entry } of definitions) {
        const fields = groups.get(entry.group) ?? {};
        if (Object.hasOwn(fields, entry.key))
            throw new AssistantInstructionError("invalid_registration");

        fields[entry.key] = z.string().refine((value) => value.trim().length > 0);
        groups.set(entry.group, fields);
    }

    const shape: Record<string, z.ZodType> = { version: z.literal(1) };
    for (const [group, fields] of groups)
        shape[group] = z.strictObject(fields);

    return z.strictObject(shape);
}
