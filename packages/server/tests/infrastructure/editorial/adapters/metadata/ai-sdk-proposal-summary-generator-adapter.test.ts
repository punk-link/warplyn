import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import {
    AiSdkProposalSummaryGeneratorAdapter,
} from "../../../../../src/infrastructure/editorial/adapters/metadata/ai-sdk-proposal-summary-generator-adapter.js";
import type { StructuredModelExecutor } from "../../../../../src/application/model-execution/ports/structured-model-executor.js";
import { generated } from "../../../../../test-support/effective-model-call-fixture-utils.js";


test(
    "real SDK boundary accepts a 240-code-unit summary and rejects a 241-code-unit summary",
    async () => {
        for (const length of [240, 241]) {
            const model = new MockLanguageModelV3(
                {
                    doGenerate: async () => generated(JSON.stringify({ summaries: [{ changeId: "change", summary: "x".repeat(length) }] })),
                }
            );
            const adapter = new AiSdkProposalSummaryGeneratorAdapter(model);
            const result = adapter.summarize(
                [{ id: "change", baseStart: 0, baseEnd: 1, baseLines: ["Before"], proposalLines: ["After"] }],
                "en",
                new AbortController().signal,
            );
            if (length === 240)
                assert.equal((await result)[0]?.summary.length, 240);
            else
                await assert.rejects(result);

            assert.equal(model.doGenerateCalls.length, 1);
        }
    }
);


test(
    "summary schema accepts 240 code units and rejects empty or 241-code-unit summaries",
    async () => {
        const executor: StructuredModelExecutor = {
            async generate(request) {
                for (const length of [1, 239, 240])
                    assert.ok(request.schema.safeParse({ summaries: [{ changeId: "change", summary: "x".repeat(length) }] }).success);

                for (const length of [0, 241])
                    assert.equal(request.schema.safeParse({ summaries: [{ changeId: "change", summary: "x".repeat(length) }] }).success, false);

                return { output: request.schema.parse({ summaries: [{ changeId: "change", summary: "x".repeat(240) }] }), finishReason: "stop", usage: {} };
            },
        };
        const adapter = new AiSdkProposalSummaryGeneratorAdapter(new MockLanguageModelV3({}), undefined, executor);
        const result = await adapter.summarize(
            [{ id: "change", baseStart: 0, baseEnd: 1, baseLines: ["Before"], proposalLines: ["After"] }],
            "en",
            new AbortController().signal,
        );
        assert.equal(result[0]?.summary.length, 240);
    }
);


test(
    "each change and each side receives its own 6000-code-unit input budget after joining lines",
    async () => {
        const executor: StructuredModelExecutor = {
            async generate(request) {
                const changes = JSON.parse(request.prompt);
                assert.equal(changes.length, 3);
                assert.equal(changes[0].original, "a".repeat(5999) + "\n");
                assert.equal(changes[0].proposed, "b".repeat(6000));
                assert.equal(changes[1].original, "c".repeat(6000));
                assert.equal(changes[1].proposed, "short");
                assert.equal(changes[2].original, "😀".repeat(3000));
                assert.equal(changes[2].proposed, "d".repeat(6000));

                return { output: request.schema.parse({ summaries: [] }), finishReason: "stop", usage: {} };
            },
        };
        const adapter = new AiSdkProposalSummaryGeneratorAdapter(new MockLanguageModelV3({}), undefined, executor);
        await adapter.summarize(
            [
                { id: "first", baseStart: 0, baseEnd: 1, baseLines: ["a".repeat(5999), "tail"], proposalLines: ["b".repeat(6001)] },
                { id: "second", baseStart: 1, baseEnd: 2, baseLines: ["c".repeat(6000)], proposalLines: ["short"] },
                { id: "third", baseStart: 2, baseEnd: 3, baseLines: ["😀".repeat(3001)], proposalLines: ["d".repeat(6001)] },
            ],
            "en",
            new AbortController().signal,
        );
    }
);
