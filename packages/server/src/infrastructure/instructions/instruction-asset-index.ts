import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";

import { assistantInstructionRegistry } from "../../application/assistant/instructions/registry/assistant-instruction-registry.js";
import { AssistantInstructionError } from "./assistant-instruction-error.js";
import { isSafeAssistantInstructionAssetName } from "./assistant-instruction-asset-path.js";
import { parseInstructionSections } from "./instruction-section-parser.js";


type Definition = typeof assistantInstructionRegistry[number];
type IndexedAsset = { content: string; versionHash: string } | AssistantInstructionError;


const placeholderPattern = /\{\{([A-Za-z][A-Za-z0-9]*)\}\}/g;
const windowsLineBreakPattern = /\r\n/g;
const byteOrderMark = "\uFEFF";
const defaultIndexes = new Map<string, InstructionAssetIndex>();


export interface InstructionAssetIndex {
    assets: ReadonlyMap<string, IndexedAsset>;
    files: readonly string[];
    errors: string[];
    validationErrors?: string[];
    compositionHashes: Map<string, string>;
}


export function getInstructionAssetIndex(root: string, shared: boolean): InstructionAssetIndex {
    const existing = shared ? defaultIndexes.get(root) : undefined;
    if (existing)
        return existing;

    const index = loadInstructionAssetIndex(root);
    if (shared)
        defaultIndexes.set(root, index);

    return index;
}


function loadInstructionAssetIndex(root: string): InstructionAssetIndex {
    const assets = new Map<string, IndexedAsset>();
    const index: InstructionAssetIndex = { assets, files: [], errors: [], compositionHashes: new Map() };
    try {
        index.files = listMarkdownAssets(root);
    } catch {
        index.errors.push("assistant instruction assets: missing_directory");
    }

    const files = new Map<string, Definition[]>();
    for (const definition of assistantInstructionRegistry) {
        const entries = files.get(definition.file) ?? [];
        entries.push(definition);
        files.set(definition.file, entries);
    }

    for (const [file, definitions] of files)
        indexFile(root, file, definitions, assets, index.errors);

    return index;
}


function indexFile(root: string, file: string, definitions: Definition[], assets: Map<string, IndexedAsset>, errors: string[]): void {
    try {
        const content = readAsset(root, file);
        const grouped = definitions.some((definition) => "section" in definition);
        const sections = grouped ? parseInstructionSections(content) : new Map([["", canonicalContent(content)]]);
        const registered = new Set<string>(definitions.map((definition) => "section" in definition ? definition.section : ""));
        for (const section of sections.keys()) {
            if (!registered.has(section))
                throw new AssistantInstructionError("invalid_registration");
        }

        for (const definition of definitions)
            assets.set(definition.id, indexSection(definition, sections, errors));
    } catch (error) {
        const safe = error instanceof AssistantInstructionError ? error : new AssistantInstructionError("invalid_registration");
        for (const definition of definitions)
            assets.set(definition.id, safe);
    }
}


function readAsset(root: string, file: string): string {
    if (!isSafeAssistantInstructionAssetName(file))
        throw new AssistantInstructionError("invalid_registration");

    try {
        const content = readFileSync(resolve(root, file), "utf8");
        const withoutByteOrderMark = content.startsWith(byteOrderMark) ? content.slice(1) : content;

        return withoutByteOrderMark.replace(windowsLineBreakPattern, "\n");
    } catch {
        throw new AssistantInstructionError("missing_asset");
    }
}


function canonicalContent(content: string): string {
    return content.endsWith("\n") ? content.slice(0, -1) : content;
}


function indexSection(definition: Definition, sections: ReadonlyMap<string, string>, errors: string[]): IndexedAsset {
    const key = "section" in definition ? definition.section : "";
    const content = sections.get(key);
    if (content === undefined || !content.trim())
        return new AssistantInstructionError("invalid_registration");

    const variables = new Set([...content.matchAll(placeholderPattern)].map((match) => match[1]!));
    if (content.replace(placeholderPattern, "").includes("{{") || variables.size !== definition.variables.length ||
        definition.variables.some((name) => !variables.has(name))) {
        errors.push(`${definition.id}: variable_mismatch`);
        return new AssistantInstructionError("invalid_registration");
    }

    const versionHash = createHash("sha256").update(
        JSON.stringify(
            {
                schemaVersion: 1,
                id: definition.id,
                file: definition.hashIdentity,
                compositionVersion: definition.compositionVersion,
                variables: definition.variables,
                applicableTools: definition.applicableTools,
                content,
            }
        ),
        "utf8"
    ).digest("hex");

    return { content, versionHash };
}


function listMarkdownAssets(directory: string, prefix = ""): string[] {
    return readdirSync(directory, { withFileTypes: true }).flatMap(
        (entry) => {
            const path = prefix ? `${prefix}/${entry.name}` : entry.name;
            if (entry.isDirectory())
                return listMarkdownAssets(resolve(directory, entry.name), path);

            return entry.isFile() && entry.name.endsWith(".md") ? [path] : [];
        }
    );
}
