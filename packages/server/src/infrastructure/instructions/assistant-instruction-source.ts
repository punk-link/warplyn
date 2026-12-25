import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve, sep } from "node:path";

import { assistantInstructionCompositions } from "../../application/assistant/instructions/composition/assistant-instruction-compositions.js";
import type { AssistantInstructionAssetVariables } from "../../application/assistant/instructions/variables/assistant-instruction-asset-variables.js";
import type { AssistantInstructionCompositionInput } from "../../application/assistant/instructions/composition/assistant-instruction-composition-input.js";
import type { AssistantInstructionCompositionName } from "../../application/assistant/instructions/composition/assistant-instruction-composition-name.js";
import type { AssistantInstructionCondition } from "../../application/assistant/instructions/composition/assistant-instruction-condition.js";
import { assistantInstructionRegistry } from "../../application/assistant/instructions/registry/assistant-instruction-registry.js";
import type { AssistantInstructionId } from "../../application/assistant/instructions/registry/assistant-instruction-id.js";
import type { AssistantInstructionVariables } from "../../application/assistant/instructions/variables/assistant-instruction-variables.js";
import type { EditorialInstructionRenderer } from "../../application/editorial/contracts/editorial-instruction-renderer.js";
import { AssistantInstructionError } from "./assistant-instruction-error.js";
import { isSafeAssistantInstructionAssetName } from "./assistant-instruction-asset-path.js";
import { validateAssistantInstructionAssets } from "./assistant-instruction-validation.js";


const placeholderPattern = /\{\{([A-Za-z][A-Za-z0-9]*)\}\}/g;
const byteOrderMark = "\uFEFF";
const windowsLineBreakPattern = /\r\n/g;
const currentAssetSchemaVersion = 1;


export class AssistantInstructionSource implements EditorialInstructionRenderer {
    private readonly root: string;


    constructor(root = process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR ?? resolve(import.meta.dirname, "../../application/assistant/instructions")) {
        this.root = resolve(root);
    }


    render<Id extends AssistantInstructionId>(id: Id, variables: AssistantInstructionVariables<Id>): { text: string; versionHash: string } {
        const definition = this.getDefinition(id);
        const content = this.readContent(id, definition.file);
        const provided = variables && typeof variables === "object" ? variables as Record<string, unknown> : {};
        const expectedNames = [...definition.variables];
        const providedNames = Object.keys(provided);
        const expectedSet = new Set<string>(expectedNames);
        if (providedNames.length !== expectedNames.length || providedNames.some((name) => !expectedSet.has(name)) ||
            expectedNames.some((name) => typeof provided[name] !== "string"))
            throw new AssistantInstructionError("invalid_variables");

        const placeholders = [...content.matchAll(placeholderPattern)].map((match) => match[1]!);
        const uniquePlaceholders = new Set(placeholders);
        if (hasInvalidTemplateMarker(content) ||
            uniquePlaceholders.size !== expectedNames.length || expectedNames.some((name) => !uniquePlaceholders.has(name)))
            throw new AssistantInstructionError("invalid_registration");

        const text = content.replace(placeholderPattern, (_match, name: string) => provided[name] as string);

        return { text, versionHash: this.getVersionHash(id) };
    }


    renderComposition(input: AssistantInstructionCompositionInput): { text: string; versionHash: string } {
        const context = getCompositionRenderContext(input);
        const composition = assistantInstructionCompositions[input.name];
        const separator = "separator" in composition ? composition.separator : "\n\n";
        const sections = composition.sections.flatMap(
            (section) => {
                if ("when" in section && section.when && !context.conditions[section.when])
                    return [];

                if (section.kind === "runtime") {
                    const runtimeText = context.runtimeValues[section.id];
                    return runtimeText === undefined ? [] : [runtimeText];
                }

                const variables = context.assetVariables[section.id] ?? {};

                return [this.render(section.id, variables as never).text];
            }
        );

        return { text: sections.join(separator), versionHash: this.getCompositionVersionHash(input.name) };
    }


    getVersionHash(id: AssistantInstructionId): string {
        const definition = this.getDefinition(id);
        const content = this.readContent(id, definition.file);
        return hash(
            JSON.stringify(
                {
                    schemaVersion: currentAssetSchemaVersion,
                    id,
                    file: definition.file,
                    compositionVersion: definition.compositionVersion,
                    variables: definition.variables,
                    applicableTools: definition.applicableTools,
                    content,
                }
            )
        );
    }


    getCompositionVersionHash(name: AssistantInstructionCompositionName): string {
        const composition = assistantInstructionCompositions[name];
        const separator = "separator" in composition ? composition.separator : "\n\n";
        const sections = composition.sections.map(
            (section) => section.kind === "asset"
                ? { ...section, versionHash: this.getVersionHash(section.id) }
                : section
        );

        return hash(
            JSON.stringify(
                {
                    schemaVersion: currentAssetSchemaVersion,
                    name,
                    version: composition.version,
                    separator,
                    sections,
                }
            )
        );
    }


    getVersionHashes(): Record<AssistantInstructionId, string> {
        return Object.fromEntries(assistantInstructionRegistry.map(({ id }) => [id, this.getVersionHash(id)])) as Record<AssistantInstructionId, string>;
    }


    validate(): string[] {
        return validateAssistantInstructionAssets(
            {
                root: this.root,
                readContent: (id, file) => this.readContent(id, file),
                getVersionHash: (id) => this.getVersionHash(id),
                getCompositionVersionHash: (name) => this.getCompositionVersionHash(name),
            }
        );
    }


    private getDefinition(id: AssistantInstructionId) {
        const definition = assistantInstructionRegistry.find((entry) => entry.id === id);
        if (!definition)
            throw new AssistantInstructionError("invalid_registration");

        return definition;
    }


    private readContent(id: AssistantInstructionId, file: string): string {
        if (!isSafeAssistantInstructionAssetName(file))
            throw new AssistantInstructionError("invalid_registration");

        const assetPath = resolve(this.root, file);
        if (!assetPath.startsWith(`${this.root}${sep}`))
            throw new AssistantInstructionError("invalid_registration");

        let content: string;
        try {
            content = readFileSync(assetPath, "utf8");
        } catch {
            throw new AssistantInstructionError("missing_asset");
        }

        const withoutByteOrderMark = content.startsWith(byteOrderMark) ? content.slice(1) : content;
        const normalizedLineBreaks = withoutByteOrderMark.replace(windowsLineBreakPattern, "\n");
        const canonical = normalizedLineBreaks.endsWith("\n")
            ? normalizedLineBreaks.slice(0, -1)
            : normalizedLineBreaks;
        if (!canonical.trim())
            throw new AssistantInstructionError("invalid_registration");

        if (hasInvalidTemplateMarker(canonical))
            throw new AssistantInstructionError("invalid_registration");

        return canonical;
    }
}


interface InstructionCompositionRenderContext {
    conditions: Partial<Record<AssistantInstructionCondition, boolean>>;
    assetVariables: AssistantInstructionAssetVariables;
    runtimeValues: Partial<Record<"resolved-skill-instructions", string>>;
}


function getCompositionRenderContext(input: AssistantInstructionCompositionInput): InstructionCompositionRenderContext {
    switch (input.name) {
        case "routing":
            return {
                conditions: { selection: input.scope === "selection" },
                assetVariables: {
                    "assistant.routing": { interfaceLocale: input.interfaceLocale, availableSkills: input.availableSkills },
                },
                runtimeValues: input.resolvedSkillInstructions.length > 0
                    ? { "resolved-skill-instructions": input.resolvedSkillInstructions.join("\n\n") }
                    : {},
            };
        case "chatReply":
            return {
                conditions: { selection: input.scope === "selection" },
                assetVariables: {},
                runtimeValues: {}
            };
        case "actionIntentVerification":
        case "replacementVerification":
            return {
                conditions: {},
                assetVariables: {},
                runtimeValues: {}
            };
        case "chatContext":
            return {
                conditions: { [input.kind]: true },
                assetVariables: {},
                runtimeValues: {}
            };
        case "alternativeTitle":
        case "alternativeOpening":
        case "alternativeDiscussion":
            return {
                conditions: {},
                assetVariables: {},
                runtimeValues: {}
            };
    }
}


function hash(value: string): string {
    return createHash("sha256").update(value, "utf8").digest("hex");
}


function hasInvalidTemplateMarker(content: string): boolean {
    return content.replace(placeholderPattern, "").includes("{{");
}


