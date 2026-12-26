import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";

import { AssistantInstructionError } from "../../../src/infrastructure/instructions/assistant-instruction-error.js";
import { AssistantInstructionSource } from "../../../src/infrastructure/instructions/assistant-instruction-source.js";
import { assistantInstructionRegistry } from "../../../src/application/assistant/instructions/registry/assistant-instruction-registry.js";
import { editorialInstructionIds } from "../../../src/application/editorial/contracts/editorial-instruction-renderer.js";
import { AiSdkAssistantActionIntentVerifier } from "../../../src/infrastructure/assistant/ai-sdk-assistant-action-intent-verifier.js";
import { AiSdkAssistantAgent } from "../../../src/infrastructure/assistant/ai-sdk-assistant-agent.js";
import { AI_PROVIDER } from "@skladno/shared";
import { MODEL_EXECUTION_ERROR } from "../../../src/application/model-execution/errors/model-execution-errors.js";


const source = new AssistantInstructionSource();
const versionHashPattern = /^[0-9a-f]{64}$/;


test(
    "registered Assistant instruction assets validate from the source tree",
    () => {
        assert.deepEqual(source.validate(), []);
    }
);


test(
    "model-call inventory maps every registered asset to a captured fixture group",
    () => {
        const inventory = readFileSync(new URL("../../../../../docs/development/reference/model-call-inventory.md", import.meta.url), "utf8");
        const fixtureData = readFileSync(new URL("../../../test-support/effective-model-call-instruction-fixtures.json", import.meta.url), "utf8");
        const fixtureGroups = Object.keys(JSON.parse(fixtureData));
        const mappings = getRegisteredInstructionMappings(inventory);
        const registeredIds = assistantInstructionRegistry.map(({ id }) => id).sort();
        const registeredEditorialIds = registeredIds.filter((id) => id.startsWith("editorial."));

        assert.deepEqual(mappings.map(([id]) => id).sort(), registeredIds);
        assert.deepEqual(registeredEditorialIds, [...editorialInstructionIds].sort());
        assert.equal(new Set(mappings.map(([id]) => id)).size, mappings.length);
        for (const [id, groups] of mappings) {
            for (const group of groups.split(", "))
                assert.ok(fixtureGroups.includes(group), `${id} references missing fixture group ${group}`);
        }
    }
);


test(
    "rendering substitutes only declared variables and does not rescan their values",
    () => {
        const rendered = source.render(
            "assistant.routing",
            {
                interfaceLocale: "fr",
                availableSkills: "synthetic-skill: keep {{literal}} as data.",
            }
        );

        assert.ok(rendered.text.includes("Interface locale fr."));
        assert.ok(rendered.text.includes("synthetic-skill: keep {{literal}} as data."));
        assert.match(rendered.versionHash, versionHashPattern);
        assert.equal(
            rendered.versionHash,
            source.render(
                "assistant.routing",
                {
                    interfaceLocale: "es",
                    availableSkills: "different synthetic skill",
                }
            ).versionHash
        );
    }
);


test(
    "instruction rendering rejects missing and unknown variables safely",
    () => {
        const render = source.render as (id: string, variables: Record<string, string>) => unknown;

        assert.throws(
            () => render.call(source, "assistant.routing", { interfaceLocale: "en" }),
            { name: "AssistantInstructionError", code: "invalid_variables", message: "assistant_instruction_unavailable" },
        );
        assert.throws(
            () => render.call(source, "assistant.routing", { interfaceLocale: "en", availableSkills: "", extra: "ignored" }),
            { name: "AssistantInstructionError", code: "invalid_variables", message: "assistant_instruction_unavailable" },
        );
    }
);


test(
    "instruction and composition hashes are deterministic and exclude request values",
    () => {
        const routing = source.getCompositionVersionHash("routing");
        assert.equal(routing, source.getCompositionVersionHash("routing"));
        assert.match(routing, versionHashPattern);
        assert.notEqual(routing, source.getCompositionVersionHash("chatReply"));

        const rendered = source.renderComposition(
            {
                name: "routing",
                interfaceLocale: "en",
                availableSkills: "First synthetic Skill summary",
                resolvedSkillInstructions: ["First synthetic Skill instructions"],
                scope: "selection",
            }
        );
        const changedRequest = source.renderComposition(
            {
                name: "routing",
                interfaceLocale: "fr",
                availableSkills: "Another synthetic Skill summary",
                resolvedSkillInstructions: ["Another synthetic Skill instructions"],
                scope: "selection",
            }
        );
        assert.equal(rendered.versionHash, changedRequest.versionHash);
        assert.ok(rendered.text.indexOf("First synthetic Skill summary") < rendered.text.indexOf("First synthetic Skill instructions"));
        assert.ok(rendered.text.endsWith(source.render("assistant.selection-context-policy", {}).text));
        assert.ok(
            !source.renderComposition(
                {
                    name: "routing",
                    interfaceLocale: "en",
                    availableSkills: "Synthetic Skill summary",
                    resolvedSkillInstructions: [],
                    scope: "article",
                }
            ).text.endsWith(source.render("assistant.selection-context-policy", {}).text)
        );
    }
);


test(
    "conditional chat context composition renders only the selected registered section",
    () => {
        assert.equal(
            source.renderComposition({ name: "chatContext", kind: "selection" }).text,
            source.render("assistant.chat.selection-context", {}).text,
        );
        assert.equal(
            source.renderComposition({ name: "chatContext", kind: "article-unread" }).text,
            source.render("assistant.chat.article-unread", {}).text,
        );
    }
);


test(
    "missing and malformed assets produce safe errors without exposing asset paths",
    () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-instructions-"));
        try {
            const missing = new AssistantInstructionSource(root);
            assert.throws(
                () => missing.render("assistant.routing", { interfaceLocale: "en", availableSkills: "" }),
                (error: unknown) => {
                    assert.ok(error instanceof AssistantInstructionError);
                    assert.equal(error.code, "missing_asset");
                    assert.equal(error.message, "assistant_instruction_unavailable");
                    assert.ok(!error.message.includes(root));

                    return true;
                }
            );

            writeFileSync(join(root, "assistant-routing.md"), "{{unregistered}}", "utf8");
            const malformed = new AssistantInstructionSource(root);
            assert.throws(
                () => malformed.render("assistant.routing", { interfaceLocale: "en", availableSkills: "" }),
                {
                    name: "AssistantInstructionError",
                    code: "invalid_registration",
                    message: "assistant_instruction_unavailable",
                }
            );
            assert.ok(malformed.validate().some((error) => error === "assistant.routing: variable_mismatch"));
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "missing routing guidance fails before the Assistant calls the model",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-instructions-missing-"));
        try {
            const model = new MockLanguageModelV3({});
            const engine = new AiSdkAssistantAgent(
                {
                    languageModel: model,
                    provider: AI_PROVIDER.OPENAI,
                    storeResponses: false,
                    instructionSource: new AssistantInstructionSource(root),
                }
            );

            await assert.rejects(
                async () => {
                    for await (const _event of engine.streamAssistant(
                        {
                            message: "Hello",
                            article: "",
                            scope: "article",
                            instructions: [],
                            history: [],
                            skills: [],
                            tools: [],
                        },
                        new AbortController().signal
                    ))
                        void _event;
                },
                { code: MODEL_EXECUTION_ERROR.PROVIDER, message: MODEL_EXECUTION_ERROR.PROVIDER }
            );
            assert.equal(model.doStreamCalls.length, 0);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "missing verifier guidance denies authorization before the model call",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-verifier-instructions-"));
        try {
            const model = new MockLanguageModelV3({});
            const verifier = new AiSdkAssistantActionIntentVerifier(model, undefined, undefined, new AssistantInstructionSource(root));

            await assert.rejects(
                verifier.verify("Apply the edit.", "apply_article_edit", { target: "article" }, new AbortController().signal),
                { name: "AssistantInstructionError", message: "assistant_instruction_unavailable" }
            );
            assert.equal(model.doGenerateCalls.length, 0);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


function getRegisteredInstructionMappings(inventory: string): [string, string][] {
    const sectionStart = "<!-- model-instruction-assets:start -->";
    const sectionEnd = "<!-- model-instruction-assets:end -->";
    const instructionMappingPattern = /^`([^`]+)` => `([^`]+)`$/gmu;
    const start = inventory.indexOf(sectionStart);
    const end = inventory.indexOf(sectionEnd);
    assert.ok(start >= 0 && end > start, "The model-call inventory must list registered instruction assets.");

    const section = inventory.slice(start + sectionStart.length, end);

    return [...section.matchAll(instructionMappingPattern)].map(([, id, groups]) => [id!, groups!]);
}
