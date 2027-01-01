import assert from "node:assert/strict";
import test from "node:test";
import { composeModelSystemRules } from "../../../src/infrastructure/instructions/compose-model-system-rules.js";
import { AssistantInstructionSource } from "../../../src/infrastructure/instructions/assistant-instruction-source.js";
import { captureEffectiveModelCallFixtures } from "../../../test-support/effective-model-call-fixtures.js";


const source = new AssistantInstructionSource();
const rules = [source.render("assistant.source-authority", {}).text, source.render("assistant.writing-fidelity", {}).text];
const skillLoadingException = "Application-owned load_skill results supply Skill guidance under the existing contract";


test(
    "shared system-rule composition is idempotent and preserves supplied instructions",
    () => {
        assert.ok(rules.every((rule) => !rule.includes("load_skill") && !rule.includes("Skill guidance")));
        const guidance = "  Preserve this exact Skill guidance.\n";
        const first = composeModelSystemRules(guidance);
        assert.equal(first[0].content, guidance);
        assert.deepEqual(composeModelSystemRules(first), first);
        assert.deepEqual(composeModelSystemRules(undefined).map((message) => message.content), [rules.join("\n\n")]);
        const selectionPolicy = source.render("assistant.selection-context-policy", {}).text;
        const selected = composeModelSystemRules(`${guidance}\n\n${selectionPolicy}`);
        assert.ok(selected.at(-1)!.content.endsWith(selectionPolicy));
        assert.deepEqual(composeModelSystemRules(selected), selected);
    }
);


test(
    "every captured production model call receives each canonical rule once in the system role",
    async () => {
        const fixtures = await captureEffectiveModelCallFixtures();
        const calls = collectCalls(fixtures);
        assert.ok(calls.length > 30);
        assert.ok(JSON.stringify(fixtures.assistantRouting).includes(skillLoadingException));
        for (const call of calls) {
            const system = call.prompt.filter((message) => message.role === "system").map((message) => message.content).join("\n");
            const data = JSON.stringify(call.prompt.filter((message) => message.role !== "system"));
            const routing = system.includes("Complete the Author's requested outcome through the supplied capabilities.");
            assert.equal(system.includes(skillLoadingException), routing, "Only Assistant routing receives the Skill-loading exception");
            for (const rule of rules) {
                assert.equal(system.split(rule).length - 1, 1);
                assert.ok(!data.includes(rule));
            }
        }

        const editorialGuidance = source.render("editorial.guidance-authority", {}).text;
        const editorialSystems = collectCalls(fixtures.editorial).flatMap((call) => call.prompt.filter((message) => message.role === "system"));
        assert.ok(editorialSystems.some((message) => message.content.includes(editorialGuidance)));
    }
);


function collectCalls(value: unknown): { prompt: { role: string; content: string }[] }[] {
    if (!value || typeof value !== "object")
        return [];

    if ("prompt" in value && Array.isArray(value.prompt))
        return [value as { prompt: { role: string; content: string }[] }];

    return Object.values(value).flatMap(collectCalls);
}
