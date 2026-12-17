import assert from "node:assert/strict";
import test from "node:test";
import { addOfflineRepeatabilityChecks } from "./assistant-evaluation-offline.mjs";


test("offline repeatability rejects different effective routes", () => {
    const samples = [
        { id: "selection", routing: { calls: [{ capability: "inspect_article" }], discoveries: [], instructionHashes: [] }, checks: [] },
        { id: "selection", routing: { calls: [{ capability: "inspect_linked_articles" }], discoveries: [], instructionHashes: [] }, checks: [] },
    ];

    assert.deepEqual(addOfflineRepeatabilityChecks(samples, 2), ["selection"]);
    assert.deepEqual(samples.map((sample) => sample.checks[0]), [
        { dimension: "routing", name: "repeated route traces match", pass: false },
        { dimension: "routing", name: "repeated route traces match", pass: false },
    ]);
});


test("offline repeatability rejects a missing or unexpected scenario pair", () => {
    const sample = { id: "present", routing: { calls: [], discoveries: [], instructionHashes: [] }, checks: [] };
    const failures = addOfflineRepeatabilityChecks([sample], 2, ["present", "missing"]);

    assert.deepEqual(failures, ["present", "missing"]);
    assert.deepEqual(sample.checks, [{ dimension: "routing", name: "repeated route traces match", pass: false }]);
});
