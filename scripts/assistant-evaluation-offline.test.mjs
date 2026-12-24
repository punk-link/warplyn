import assert from "node:assert/strict";
import test from "node:test";
import { addOfflineRepeatabilityChecks } from "./assistant-evaluation-offline.mjs";
import { summarizeEvaluationOutcomes } from "./assistant-evaluation-outcomes.mjs";


test(
    "offline repeatability rejects different effective routes",
    () => {
        const samples = [
            { id: "selection", routing: { calls: [{ capability: "inspect_article" }], discoveries: [], instructionHashes: [] }, checks: [] },
            { id: "selection", routing: { calls: [{ capability: "inspect_linked_articles" }], discoveries: [], instructionHashes: [] }, checks: [] },
        ];

        assert.deepEqual(addOfflineRepeatabilityChecks(samples, 2), ["selection"]);
        assert.deepEqual(
            samples.map((sample) => sample.checks[0]),
            [
                { dimension: "routing", name: "repeated route traces match", pass: false },
                { dimension: "routing", name: "repeated route traces match", pass: false },
            ]
        );
    }
);


test(
    "offline repeatability rejects a missing or unexpected scenario pair",
    () => {
        const sample = { id: "present", routing: { calls: [], discoveries: [], instructionHashes: [] }, checks: [] };
        const failures = addOfflineRepeatabilityChecks([sample], 2, ["present", "missing"]);

        assert.deepEqual(failures, ["present", "missing"]);
        assert.deepEqual(sample.checks, [{ dimension: "routing", name: "repeated route traces match", pass: false }]);
    }
);


test(
    "routing and writing outcomes fail independently and keep failed repeats",
    () => {
        const routeFailure = {
            id: "selection",
            sample: 1,
            checks: [
                { dimension: "routing", name: "calls expected capability", pass: false },
            ],
            usage: { providerCalls: 0, costDollars: 0 }
        };
        const writingPass = {
            id: "selection-fidelity",
            sample: 1,
            checks: [
                { dimension: "writing", name: "preserves source numbers", pass: true },
            ],
            usage: { providerCalls: 0, costDollars: 0 }
        };
        const routingBroken = summarizeEvaluationOutcomes({ routingSamples: [routeFailure], writingSamples: [writingPass] }, { offline: true });

        assert.equal(routingBroken.routing.failedSamples, 1);
        assert.equal(routingBroken.writing.passedSamples, 1);
        assert.equal(routingBroken.routing.failedRepeats[0].sample, 1);
        assert.equal(routingBroken.routing.costDollars, 0);
        assert.equal(routingBroken.writing.unknownCostSamples, 0);

        const routePass = {
            id: "selection",
            sample: 1,
            checks: [
                { dimension: "routing", name: "calls expected capability", pass: true },
            ],
            usage: { providerCalls: 0, costDollars: 0 }
        };
        const writingFailure = {
            id: "selection-fidelity",
            sample: 2,
            checks: [
                { dimension: "writing", name: "preserves source numbers", pass: false },
            ],
            usage: { providerCalls: 0, costDollars: 0 }
        };
        const rewriteBroken = summarizeEvaluationOutcomes(
            { routingSamples: [routePass], writingSamples: [writingPass, writingFailure] },
            { offline: true }
        );

        assert.equal(rewriteBroken.routing.passedSamples, 1);
        assert.equal(rewriteBroken.writing.failedSamples, 1);
        assert.deepEqual(rewriteBroken.writing.failedRepeats.map(({ sample }) => sample), [2]);
    }
);


test(
    "unknown evaluation costs remain unknown instead of becoming zero",
    () => {
        const result = summarizeEvaluationOutcomes(
            {
                writingSamples: [{
                    id: "selection-fidelity",
                    sample: 2,
                    checks: [{ dimension: "writing", name: "preserves links", pass: false }],
                    usage: { providerCalls: 1, costDollars: null }
                }]
            }
        );

        assert.equal(result.writing.costDollars, null);
        assert.equal(result.writing.unknownCostSamples, 1);
    }
);
