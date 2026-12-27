import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3GenerateResult } from "@ai-sdk/provider";

import { MODEL_EXECUTION_ERROR } from "../../../../../src/application/model-execution/errors/model-execution-errors.js";
import {
    AiSdkProposalSummaryGeneratorAdapter,
} from "../../../../../src/infrastructure/editorial/adapters/metadata/ai-sdk-proposal-summary-generator-adapter.js";
import { ArticleTitleGenerator } from "../../../../../src/infrastructure/editorial/adapters/metadata/article-title-generator.js";
import { AiSdkStructuredModelExecutor } from "../../../../../src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.js";
import {
    AiSdkRevisionDescriptionGeneratorAdapter,
} from "../../../../../src/infrastructure/editorial/adapters/metadata/ai-sdk-revision-description-generator-adapter.js";


function generated(text: string, finishReason: LanguageModelV3GenerateResult["finishReason"]) {
    return {
        content: [{ type: "text" as const, text }],
        finishReason,
        usage: {
            inputTokens: { total: 0, noCache: 0, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 0, text: 0, reasoning: 0 },
        },
        warnings: [],
    } satisfies LanguageModelV3GenerateResult;
}


test(
    "title generation rejects output stopped by the token limit",
    async () => {
        const model = new MockLanguageModelV3({ doGenerate: generated("Partial title", { unified: "length", raw: undefined }) });
        const adapter = new ArticleTitleGenerator(new AiSdkStructuredModelExecutor(model));

        await assert.rejects(adapter.generate("Article", new AbortController().signal), { code: MODEL_EXECUTION_ERROR.INVALID_OUTPUT });
    }
);


test(
    "alternatives require three complete validated suggestions",
    async () => {
        const input = { kind: "title", baseRevisionId: "revision", content: "Source writing", title: "Original" } as const;
        const valid = new ArticleTitleGenerator(
            new AiSdkStructuredModelExecutor(
                new MockLanguageModelV3(
                    {
                        doGenerate: generated('{"suggestions":["One","Two","Three"]}', { unified: "stop", raw: undefined }),
                    }
                )
            )
        );
        assert.deepEqual(await valid.alternatives(input, new AbortController().signal), ["One", "Two", "Three"]);
        const partial = new ArticleTitleGenerator(
            new AiSdkStructuredModelExecutor(
                new MockLanguageModelV3(
                    {
                        doGenerate: generated('{"suggestions":["One","Two","Three"]}', { unified: "length", raw: undefined }),
                    }
                )
            )
        );
        await assert.rejects(partial.alternatives(input, new AbortController().signal));
        const malformed = new ArticleTitleGenerator(
            new AiSdkStructuredModelExecutor(
                new MockLanguageModelV3(
                    {
                        doGenerate: generated('{"suggestions":["One"]}', { unified: "stop", raw: undefined }),
                    }
                )
            )
        );
        await assert.rejects(malformed.alternatives(input, new AbortController().signal));
    }
);


test(
    "alternatives send saved style guidance and current Author instructions to the provider",
    async () => {
        const model = new MockLanguageModelV3(
            {
                doGenerate: generated('{"suggestions":["One","Two","Three"]}', { unified: "stop", raw: undefined }),
            }
        );
        const style = { globalRules: "Factual titles", articleRules: "Short titles", learnedTraits: ["Conversational"], phrasesToAvoid: ["Click here"] };
        await new ArticleTitleGenerator(new AiSdkStructuredModelExecutor(model)).alternatives(
            {
                kind: "title",
                baseRevisionId: "revision",
                content: "Source writing",
                title: "Original",
                style,
                authorInstructions: "Use a question",
            },
            new AbortController().signal
        );
        const prompt = model.doGenerateCalls[0]?.prompt;
        const message = prompt?.find((entry) => entry.role === "user");
        assert.equal(message?.role, "user");
        if (message?.role !== "user")
            throw new Error("Expected provider input");

        const text = message.content.find((part) => part.type === "text");
        assert.equal(text?.type, "text");
        if (text?.type === "text") {
            const payload = JSON.parse(text.text);
            assert.deepEqual(payload.style, style);
            assert.equal(payload.authorInstructions, "Use a question");
        }
    }
);


test(
    "title generation validates confidence, structured output, language and cancellation",
    async () => {
        for (const output of [
            '{"title":"Community gardens","confident":true}',
            '{"title":"Guess","confident":false}',
            '{"title":"","confident":true}',
            "malformed"
        ]) {
            const model = new MockLanguageModelV3({ doGenerate: generated(output, { unified: "stop", raw: undefined }) });
            const adapter = new ArticleTitleGenerator(new AiSdkStructuredModelExecutor(model));
            if (output.includes("Community")) {
                assert.equal(await adapter.generate("Community gardens", new AbortController().signal, "es"), "Community gardens");
                assert.ok(JSON.stringify(model.doGenerateCalls[0]?.prompt).includes('\\"language\\":\\"es\\"'));
            } else {
                await assert.rejects(adapter.generate("Community gardens", new AbortController().signal));
            }
        }

        const controller = new AbortController();
        controller.abort();
        const model = new MockLanguageModelV3({ doGenerate: generated('{"title":"Community gardens","confident":true}', { unified: "stop", raw: undefined }) });
        await assert.rejects(new ArticleTitleGenerator(new AiSdkStructuredModelExecutor(model)).generate("Community gardens", controller.signal));
    }
);


test(
    "Proposal summaries reject structured output stopped by the token limit",
    async () => {
        const model = new MockLanguageModelV3(
            {
                doGenerate: generated(
                    '{"summaries":[{"changeId":"change-1","summary":"A summary"}]}',
                    {
                        unified: "length",
                        raw: undefined
                    }
                )
            }
        );
        const adapter = new AiSdkProposalSummaryGeneratorAdapter(model);

        await assert.rejects(
            adapter.summarize(
                [
                    {
                        id: "change-1",
                        baseStart: 0,
                        baseEnd: 1,
                        baseLines: ["Before"],
                        proposalLines: ["After"]
                    }
                ],
                "en",
                new AbortController().signal
            ),
            { code: MODEL_EXECUTION_ERROR.INVALID_OUTPUT }
        );

    }
);


test(
    "Revision descriptions reject output stopped by the token limit",
    async () => {
        const model = new MockLanguageModelV3({ doGenerate: generated("Partial description", { unified: "length", raw: undefined }) });
        const adapter = new AiSdkRevisionDescriptionGeneratorAdapter(model);

        await assert.rejects(adapter.generate("Before", "After", "en", new AbortController().signal), { code: MODEL_EXECUTION_ERROR.INVALID_OUTPUT });
    }
);


test(
    "Revision descriptions include sentence context for partial-word edits and exclude unrelated sentences",
    async () => {
        const model = new MockLanguageModelV3({ doGenerate: generated("Adjusted terminology", { unified: "stop", raw: undefined }) });
        const adapter = new AiSdkRevisionDescriptionGeneratorAdapter(model);
        await adapter.generate(
            "Unrelated introduction. These models work. Unrelated ending.",
            "Unrelated introduction. These m work. Unrelated ending.",
            "en",
            new AbortController().signal
        );
        const prompt = JSON.stringify(model.doGenerateCalls[0]?.prompt);
        assert.ok(prompt.includes("These models work."));
        assert.ok(prompt.includes("These m work."));
        assert.ok(!prompt.includes("Unrelated introduction"));
        assert.ok(!prompt.includes("Unrelated ending"));
        assert.ok(prompt.includes("Do not invent the Author's intention"));
    }
);


test(
    "Revision descriptions fall back without a provider call when changed sentences exceed the context budget",
    async () => {
        const model = new MockLanguageModelV3();
        const adapter = new AiSdkRevisionDescriptionGeneratorAdapter(model);
        await assert.rejects(
            adapter.generate("a".repeat(12001), "b".repeat(12001), "en", new AbortController().signal),
            { code: MODEL_EXECUTION_ERROR.INVALID_OUTPUT }
        );
        assert.equal(model.doGenerateCalls.length, 0);
    }
);
