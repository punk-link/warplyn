import { readdirSync } from "node:fs";
import { resolve } from "node:path";

import { EDITORIAL_CAPABILITY } from "../../application/assistant/capabilities/definitions/editorial-capability-id.js";
import { assistantInstructionCompositions } from "../../application/assistant/instructions/composition/assistant-instruction-compositions.js";
import type { AssistantInstructionCompositionName } from "../../application/assistant/instructions/composition/assistant-instruction-composition-name.js";
import type { AssistantInstructionCondition } from "../../application/assistant/instructions/composition/assistant-instruction-condition.js";
import {
    assistantInstructionRegistry,
} from "../../application/assistant/instructions/registry/assistant-instruction-registry.js";
import type { AssistantInstructionId } from "../../application/assistant/instructions/registry/assistant-instruction-id.js";
import { AssistantInstructionError } from "./assistant-instruction-error.js";
import { isSafeAssistantInstructionAssetName } from "./assistant-instruction-asset-path.js";


const placeholderPattern = /\{\{([A-Za-z][A-Za-z0-9]*)\}\}/g;
const registeredRuntimeSections = new Set(["resolved-skill-instructions"]);
const validConditions = new Set<AssistantInstructionCondition>(["selection", "article-unread", "no-article"]);
const validToolIds = new Set(
    [
        ...Object.values(EDITORIAL_CAPABILITY),
        "find_capabilities",
        "load_skill",
        "read_selection",
    ]
);


interface InstructionValidationContext {
    root: string;
    readContent: (id: AssistantInstructionId, file: string) => string;
    getVersionHash: (id: AssistantInstructionId) => string;
    getCompositionVersionHash: (name: AssistantInstructionCompositionName) => string;
}


type RegisteredInstruction = typeof assistantInstructionRegistry[number];


export function validateAssistantInstructionAssets(context: InstructionValidationContext): string[] {
    let files: string[];
    try {
        files = listMarkdownAssets(context.root).sort();
    } catch {
        return ["assistant instruction assets: missing_directory"];
    }

    return [...validateRegisteredAssets(files, context), ...validateRegisteredCompositions(context)];
}


function listMarkdownAssets(directory: string, prefix = ""): string[] {
    return readdirSync(directory, { withFileTypes: true }).flatMap(
        (entry) => {
            const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
            if (entry.isDirectory())
                return listMarkdownAssets(resolve(directory, entry.name), relativePath);

            return entry.isFile() && entry.name.endsWith(".md") ? [relativePath] : [];
        }
    );
}


function validateRegisteredAssets(files: readonly string[], context: InstructionValidationContext): string[] {
    const errors: string[] = [];
    const seenIds = new Set<string>();
    const expectedFiles = new Set<string>();
    for (const definition of assistantInstructionRegistry) {
        if (seenIds.has(definition.id)) {
            errors.push(`${definition.id}: duplicate_id`);
            continue;
        }

        seenIds.add(definition.id);
        errors.push(...validateRegisteredAsset(definition, expectedFiles, context));
    }

    for (const file of files) {
        if (!expectedFiles.has(file))
            errors.push(`${file}: unregistered_asset`);
    }

    return errors;
}


function validateRegisteredAsset(
    definition: RegisteredInstruction,
    expectedFiles: Set<string>,
    context: InstructionValidationContext,
): string[] {
    const errors: string[] = [];
    if (expectedFiles.has(definition.file))
        errors.push(`${definition.id}: duplicate_asset`);

    expectedFiles.add(definition.file);

    if (!isSafeAssistantInstructionAssetName(definition.file))
        return [...errors, `${definition.id}: invalid_registration`];

    let content: string;
    try {
        content = context.readContent(definition.id, definition.file);
    } catch (error) {
        return [...errors, `${definition.id}: ${safeErrorCode(error)}`];
    }

    if (hasVariableMismatch(definition.variables, content))
        errors.push(`${definition.id}: variable_mismatch`);

    if (hasInvalidToolReference(definition.applicableTools))
        errors.push(`${definition.id}: invalid_tool_reference`);

    errors.push(...getStableAssetHashErrors(definition.id, context));

    return errors;
}


function getStableAssetHashErrors(id: AssistantInstructionId, context: InstructionValidationContext): string[] {
    try {
        return context.getVersionHash(id) === context.getVersionHash(id) ? [] : [`${id}: unstable_hash`];
    } catch (error) {
        return [`${id}: ${safeErrorCode(error)}`];
    }
}


function validateRegisteredCompositions(context: InstructionValidationContext): string[] {
    const errors: string[] = [];
    const names = Object.keys(assistantInstructionCompositions) as AssistantInstructionCompositionName[];
    for (const name of names) {
        if (hasInvalidCompositionReference(name))
            errors.push(`${name}: invalid_reference`);

        errors.push(...getStableCompositionHashErrors(name, context));
    }

    return errors;
}


function getStableCompositionHashErrors(name: AssistantInstructionCompositionName, context: InstructionValidationContext): string[] {
    try {
        return context.getCompositionVersionHash(name) === context.getCompositionVersionHash(name)
            ? []
            : [`${name}: unstable_composition_hash`];
    } catch (error) {
        return [`${name}: ${safeErrorCode(error)}`];
    }
}


function hasVariableMismatch(variables: readonly string[], content: string): boolean {
    const registered = new Set(variables);
    const found = new Set([...content.matchAll(placeholderPattern)].map((match) => match[1]!));
    return registered.size !== variables.length || found.size !== registered.size || [...found].some((name) => !registered.has(name));
}


function hasInvalidToolReference(tools: readonly string[]): boolean {
    return tools.some((tool) => !validToolIds.has(tool)) || new Set(tools).size !== tools.length;
}


function hasInvalidCompositionReference(name: AssistantInstructionCompositionName): boolean {
    const composition = assistantInstructionCompositions[name];
    if (!Number.isInteger(composition.version) || composition.version < 1 || hasDuplicateSections(composition.sections))
        return true;

    const registeredIds = new Set(assistantInstructionRegistry.map(({ id }) => id));

    return composition.sections.some((section) => isInvalidCompositionSection(section, registeredIds));
}


function hasDuplicateSections(sections: readonly { kind: string; id: string }[]): boolean {
    const seen = new Set<string>();
    for (const section of sections) {
        const condition = "when" in section ? section.when ?? "" : "";
        const key = `${section.kind}:${section.id}:${condition}`;
        if (seen.has(key))
            return true;

        seen.add(key);
    }

    return false;
}


function isInvalidCompositionSection(
    section: (typeof assistantInstructionCompositions)[AssistantInstructionCompositionName]["sections"][number],
    registeredIds: ReadonlySet<string>,
): boolean {
    if (section.kind === "asset")
        return !registeredIds.has(section.id) || isInvalidCondition(section);

    return !registeredRuntimeSections.has(section.id);
}


function isInvalidCondition(section: { kind: "asset"; when?: AssistantInstructionCondition }): boolean {
    return "when" in section && section.when !== undefined && !validConditions.has(section.when);
}


function safeErrorCode(error: unknown): string {
    return error instanceof AssistantInstructionError ? error.code : "invalid_registration";
}
