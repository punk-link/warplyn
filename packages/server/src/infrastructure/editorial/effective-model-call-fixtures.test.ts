import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { captureEffectiveModelCallFixtures } from "../../test-support/effective-model-call-fixtures.js";


const fixturePath = new URL("../../test-support/effective-model-call-instruction-fixtures.json", import.meta.url);


test("production model builders match the reviewed synthetic request fixtures", async () => {
    const expected = JSON.parse(readFileSync(fixturePath, "utf8"));
    const actual = await captureEffectiveModelCallFixtures();

    assert.deepEqual(actual, expected);
});


test("effective instruction fixture comparison rejects a changed section order", async () => {
    const actual = await captureEffectiveModelCallFixtures();
    const proposalFixture = actual.editorial.proposalSelection[0];
    const orderedSections = "Synthetic section alpha.\n\nSynthetic section beta.";
    const reversedSections = "Synthetic section beta.\n\nSynthetic section alpha.";
    const reordered = replaceText(proposalFixture, orderedSections, reversedSections);

    assert.notDeepEqual(reordered, proposalFixture);
    assert.throws(() => assert.deepEqual(reordered, proposalFixture));
});


test("selection policy follows conflicting editorial Skill instructions", async () => {
    const actual = await captureEffectiveModelCallFixtures();
    const proposalText = JSON.stringify(actual.editorial.proposalSelection[0]);
    const conflictIndex = proposalText.indexOf("Conflicting Skill: rewrite the whole Article");
    const policyIndex = proposalText.indexOf("Application selection-context policy, authoritative over Skill guidance:");

    assert.ok(conflictIndex >= 0);
    assert.ok(policyIndex > conflictIndex);
});


function replaceText(value: unknown, original: string, replacement: string): unknown {
    if (typeof value === "string")
        return value.replace(original, replacement);

    if (Array.isArray(value))
        return value.map((item) => replaceText(item, original, replacement));

    if (value && typeof value === "object")
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceText(item, original, replacement)]));

    return value;
}
