import assert from "node:assert/strict";
import test from "node:test";
import { addOfflineRepeatabilityChecks } from "./assistant-evaluation-offline.mjs";
import { summarizeEvaluationOutcomes } from "../reporting/assistant-evaluation-outcomes.mjs";
import { toEditorialReportSample } from "../reporting/assistant-evaluation-editorial-report-sample.mjs";


test(
    "Editorial report samples preserve grouped execution evidence and failed repeats for report consumers",
    () => {
        const result = {
            scenario: { id: "selection-fidelity", category: "editorial", sample: 2 },
            execution: {
                mode: "offline-fixture",
                status: "failed",
                failureCategory: null,
                failureOrigin: "none",
                latencyMs: 12,
                stageDiagnostics: [],
                attempts: { assistantModelCalls: 0, editorialModelCalls: 1 },
            },
            response: {
                text: "Changed source number: 42",
                checks: [{ dimension: "writing", name: "preserves source numbers", pass: false }],
                selectedScope: true,
            },
            models: { assistantCalls: 0, editorialCalls: 1, inputHash: "fixture-hash" },
            skill: { version: "1", hash: "skill-hash" },
            usage: { providerCalls: 0, inputTokens: null, outputTokens: null, costDollars: 0 },
            humanReview: { rubricVersion: "1", meaning: "not-reviewed", voice: "not-reviewed" },
        };
        const sample = toEditorialReportSample(result);
        const summary = summarizeEvaluationOutcomes({ writingSamples: [sample] }, { offline: true }).writing;

        assert.equal(sample.id, result.scenario.id);
        assert.equal(sample.sample, 2);
        assert.equal(sample.status, "failed");
        assert.equal(sample.text, result.response.text);
        assert.equal(sample.latencyMs, 12);
        for (const key of ["mode", "failureCategory", "failureOrigin", "stageDiagnostics", "attempts"])
            assert.deepEqual(sample[key], result.execution[key]);

        for (const key of ["models", "skill", "usage", "humanReview"])
            assert.deepEqual(sample[key], result[key]);

        assert.equal(summary.failedSamples, 1);
        assert.equal(summary.qualityFailureSamples, 1);
        assert.equal(summary.costDollars, 0);
        assert.deepEqual(
            summary.failedRepeats[0],
            {
                id: "selection-fidelity",
                sample: 2,
                passed: false,
                failedChecks: [{ dimension: "writing", name: "preserves source numbers" }],
                costDollars: 0,
            }
        );
        const passing = toEditorialReportSample(
            {
                ...result,
                execution: { ...result.execution, status: "passed" },
                response: { ...result.response, checks: [{ dimension: "writing", name: "preserves source numbers", pass: true }] },
            }
        );
        assert.equal(summarizeEvaluationOutcomes({ writingSamples: [passing] }, { offline: true }).writing.passedSamples, 1);
    }
);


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
                writingSamples: [
                    {
                        id: "selection-fidelity",
                        sample: 2,
                        checks: [{ dimension: "writing", name: "preserves links", pass: false }],
                        usage: { providerCalls: 1, costDollars: null }
                    }
                ]
            }
        );

        assert.equal(result.writing.costDollars, null);
        assert.equal(result.writing.unknownCostSamples, 1);
    }
);
