import { createHash } from "node:crypto";
import { resolve } from "node:path";

import { assistantInstructionCompositions } from "../../application/assistant/instructions/composition/assistant-instruction-compositions.js";
import type { AssistantInstructionAssetVariables } from "../../application/assistant/instructions/variables/assistant-instruction-asset-variables.js";
import type { AssistantInstructionCompositionInput } from "../../application/assistant/instructions/composition/assistant-instruction-composition-input.js";
import type { AssistantInstructionCompositionName } from "../../application/assistant/instructions/composition/assistant-instruction-composition-name.js";
import type { AssistantInstructionCondition } from "../../application/assistant/instructions/composition/assistant-instruction-condition.js";
import { assistantInstructionRegistry } from "../../application/assistant/instructions/registry/assistant-instruction-registry.js";
import type { AssistantInstructionId } from "../../application/assistant/instructions/registry/assistant-instruction-id.js";
import type { AssistantInstructionVariables } from "../../application/assistant/instructions/variables/assistant-instruction-variables.js";
import type { EditorialInstructionRenderer } from "../../application/editorial/ports/editorial-instruction-renderer.js";
import { AssistantInstructionError } from "./assistant-instruction-error.js";
import { validateAssistantInstructionAssets } from "./assistant-instruction-validation.js";
import { getInstructionAssetIndex, type InstructionAssetIndex } from "./instruction-asset-index.js";


const placeholderPattern = /\{\{([A-Za-z][A-Za-z0-9]*)\}\}/g;
const currentAssetSchemaVersion = 1;


export class AssistantInstructionSource implements EditorialInstructionRenderer {
    private readonly index: InstructionAssetIndex;


    constructor(root?: string) {
        const assetRoot = root ?? process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR ?? resolve(import.meta.dirname, "../../application/assistant/instructions");
        this.index = getInstructionAssetIndex(resolve(assetRoot), root === undefined);
        this.index.validationErrors ??= validateAssistantInstructionAssets(
            {
                files: this.index.files,
                readContent: (id) => this.getAsset(id).content,
                getVersionHash: (id) => this.getVersionHash(id),
                getCompositionVersionHash: (name) => this.getCompositionVersionHash(name),
            }
        );
    }


    render<Id extends AssistantInstructionId>(id: Id, variables: AssistantInstructionVariables<Id>): { text: string; versionHash: string } {
        const definition = this.getDefinition(id);
        const content = this.getAsset(id).content;
        const provided = variables && typeof variables === "object" ? variables as Record<string, unknown> : {};
        const expectedNames = [...definition.variables];
        const providedNames = Object.keys(provided);
        const expectedSet = new Set<string>(expectedNames);
        if (providedNames.length !== expectedNames.length || providedNames.some((name) => !expectedSet.has(name)) ||
            expectedNames.some((name) => typeof provided[name] !== "string"))
            throw new AssistantInstructionError("invalid_variables");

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
        return this.getAsset(id).versionHash;
    }


    getCompositionVersionHash(name: AssistantInstructionCompositionName): string {
        const cached = this.index.compositionHashes.get(name);
        if (cached)
            return cached;

        const composition = assistantInstructionCompositions[name];
        const separator = "separator" in composition ? composition.separator : "\n\n";
        const sections = composition.sections.map(
            (section) => section.kind === "asset"
                ? { ...section, versionHash: this.getCompositionAssetHash(section.id) }
                : section
        );

        const versionHash = hash(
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
        this.index.compositionHashes.set(name, versionHash);

        return versionHash;
    }


    getVersionHashes(): Record<AssistantInstructionId, string> {
        return Object.fromEntries(assistantInstructionRegistry.map(({ id }) => [id, this.getVersionHash(id)])) as Record<AssistantInstructionId, string>;
    }


    validate(): string[] {
        return [...this.index.errors, ...this.index.validationErrors ?? []];
    }


    private getDefinition(id: AssistantInstructionId) {
        const definition = definitionsById.get(id);
        if (!definition)
            throw new AssistantInstructionError("invalid_registration");

        return definition;
    }


    private getAsset(id: AssistantInstructionId) {
        const asset = this.index.assets.get(id);
        if (!asset)
            throw new AssistantInstructionError("invalid_registration");

        if (asset instanceof AssistantInstructionError)
            throw asset;

        return asset;
    }


    private getCompositionAssetHash(id: AssistantInstructionId): string {
        try {
            return this.getVersionHash(id);
        } catch (error) {
            if (!(error instanceof AssistantInstructionError))
                throw error;

            return `unavailable:${error.code}`;
        }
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
        case "modelSystemRules":
        case "replacementVerification":
        case "alternativeTitle":
        case "alternativeOpening":
        case "alternativeDiscussion":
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
    }
}


function hash(value: string): string {
    return createHash("sha256").update(value, "utf8").digest("hex");
}


const definitionsById = new Map(assistantInstructionRegistry.map((definition) => [definition.id, definition]));


