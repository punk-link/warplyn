import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { EDITORIAL_OPERATION } from "@skladno/shared";

import type { EditorialEngineRequest } from "../../../src/application/editorial/engine/requests/editorial-engine-request.js";
import { captureEffectiveModelCallFixtures } from "../../../test-support/effective-model-call-fixtures.js";
import { captureProposal } from "../../../test-support/effective-model-call-fixtures/editorial.js";
import { evaluationScenarios } from "@skladno/ai-evaluation/assistant/evaluation-scenarios";


const fixturePath = new URL("../../../test-support/effective-model-call-instruction-fixtures.json", import.meta.url);


test(
    "production model builders match the reviewed synthetic request fixtures",
    async () => {
        const expected = JSON.parse(readFileSync(fixturePath, "utf8"));
        const actual = await captureEffectiveModelCallFixtures();

        assert.deepEqual(normalizeLineEndings(actual), normalizeLineEndings(expected));
    }
);


function normalizeLineEndings(value: unknown): unknown {
    const windowsLineEndingPattern = /\r\n/gu;
    if (typeof value === "string")
        return value.replace(windowsLineEndingPattern, "\n");

    if (Array.isArray(value))
        return value.map(normalizeLineEndings);

    if (value && typeof value === "object")
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeLineEndings(item)]));

    return value;
}


test(
    "fixture comparison ignores only platform line endings",
    () => {
        assert.deepEqual(normalizeLineEndings({ content: ["alpha\r\nbeta"] }), { content: ["alpha\nbeta"] });
        assert.notDeepEqual(normalizeLineEndings("alpha\r\nbeta"), normalizeLineEndings("beta\nalpha"));
    }
);


test(
    "Assistant golden requests capture production capability subsets for each scope",
    async () => {
        const actual = await captureEffectiveModelCallFixtures();
        const contracts = actual.assistantCapabilityContracts;
        assert.deepEqual(getToolNames(contracts["no-tool"][0]), ["find_capabilities", "load_skill"]);
        assert.deepEqual(getToolNames(contracts["discover-article"][0]), ["find_capabilities", "load_skill"]);
        const articleCapabilities = [
            "inspect_article",
            "inspect_linked_articles",
            "inspect_article_style_rules",
            "inspect_translations",
            "rename_article",
            "change_article_language",
            "assign_publishing_profile",
            "find_capabilities",
            "load_skill"
        ];
        assert.deepEqual(contracts["discover-article"].slice(1).map(getToolNames), [articleCapabilities, articleCapabilities]);
        assert.deepEqual(getToolNames(contracts["prepared-translations"][0]), ["find_capabilities", "load_skill"]);
        const translationCapabilities = [
            "inspect_linked_articles",
            "inspect_translations",
            "reject_translation",
            "translate",
            "find_capabilities",
            "load_skill"
        ];
        assert.deepEqual(contracts["prepared-translations"].slice(1).map(getToolNames), [translationCapabilities, translationCapabilities]);
        assert.deepEqual(
            getToolNames(contracts["selection-proposal"][0]),
            ["generate_proposal", "find_capabilities", "read_selection", "load_skill"]
        );

        const availableCapabilities = new Set(Object.values(contracts).flatMap((calls) => calls.flatMap(getToolNames)));
        const evaluatedCapabilities = new Set(evaluationScenarios.flatMap((scenario) => scenario.required));
        for (const capability of evaluatedCapabilities)
            assert.ok(availableCapabilities.has(capability), `Golden production requests never expose ${capability}.`);
    }
);


test(
    "effective instruction fixture comparison rejects a changed section order",
    async () => {
        const reviewedFixtures = JSON.parse(readFileSync(fixturePath, "utf8"));
        const reversedRequest = createReorderedProposalRequest();
        const actual = await captureProposal(reversedRequest);
        const reversedPrompt = JSON.stringify(actual[0]);
        const betaIndex = reversedPrompt.indexOf("Synthetic section beta.");
        const alphaIndex = reversedPrompt.indexOf("Synthetic section alpha.");

        assert.ok(betaIndex >= 0);
        assert.ok(alphaIndex > betaIndex);
        assert.notDeepEqual(actual[0], reviewedFixtures.editorial.proposalSelection[0]);
    }
);


test(
    "selection policy follows conflicting editorial Skill instructions",
    async () => {
        const actual = await captureEffectiveModelCallFixtures();
        const proposalText = JSON.stringify(actual.editorial.proposalSelection[0]);
        const conflictIndex = proposalText.indexOf("Conflicting Skill: rewrite the whole Article");
        const policyIndex = proposalText.indexOf("Application selection-context policy, authoritative over Skill guidance:");

        assert.ok(conflictIndex >= 0);
        assert.ok(policyIndex > conflictIndex);
    }
);


function createReorderedProposalRequest(): EditorialEngineRequest {
    return {
        operation: EDITORIAL_OPERATION.FLOW_REVISION,
        article: "Synthetic selected passage.",
        articleSelection: true,
        selectionContext: { preceding: "Synthetic preceding context.", following: "Synthetic following context." },
        authorContext: "Preserve the synthetic term.",
        skill: {
            reference: { source: "fixture", id: "selection-rewrite", version: "1" },
            execution: { capability: "generate_proposal", operation: "flow_revision", source: "article", resultPolicy: "verified_edit" },
            instructions: "Conflicting Skill: rewrite the whole Article, including unselected text.\n\n" +
                "Synthetic section beta.\n\nSynthetic section alpha.",
        },
        targetArticleCharacterLimit: 300,
        surroundingArticleCharacterCount: 900,
    };
}


function getToolNames(call: Record<string, unknown>): string[] {
    const tools = call.tools;
    assert.ok(Array.isArray(tools));
    return tools.map((tool) => Reflect.get(tool, "name"));
}
