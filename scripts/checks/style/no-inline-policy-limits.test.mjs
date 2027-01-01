import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { ESLint, RuleTester } from "eslint";
import tseslint from "typescript-eslint";
import rule from "../../../eslint-rules/no-inline-policy-limits.mjs";


const ruleName = "project-style/no-inline-policy-limits";
const tester = new RuleTester({ languageOptions: { parser: tseslint.parser } });
tester.run(
    ruleName,
    rule,
    {
        valid: [
            "z.string().min(1).max(proposalSummaryLimits.maxSummaryLength);",
            "text.slice(0, proposalSummaryLimits.maxExcerptLength);",
            "const proposalSummaryLimits = { maxSummaryLength: 240, maxExcerptLength: 6_000 };",
            "Math.max(0, 100); const result = text.slice(0, 1);",
            "const x = { expectedHash: z.string().length(64) };",
            'const x = { expectedHash: z.union([z.string().length(64), z.literal("")]) };',
            "text.length > limits.maxLength; text.length > 0;",
            "dependencies.conversationHistory(articleId, assistantConversationLimits.maxHistoryMessages);",
            "conversationHistory(articleId, assistantConversationLimits.maxHistoryMessages);",
            "dependencies.conversationHistory(articleId); dependencies.conversationHistory(articleId, 0);",
            "dependencies.conversationHistory(12, assistantConversationLimits.maxHistoryMessages);",
            "isStepCount(assistantConversationLimits.maxToolSteps);",
        ],
        invalid: [
            "z.string().max(240);",
            "z.string().max(240 as const);",
            "text.slice(0, 6000);",
            'text["slice"](0, 6_000);',
            "text.substring(0, 6000);",
            "text.substr(0, 6000);",
            "z.array(schema).max(12 + previous.length);",
            'z.string().max(kind === "title" ? 120 : 2000);',
            "z.string().max(6 * 1000);",
            "history.slice(-12);",
            "text.length > 240;",
            "500 < words.length;",
            "const options = { maxOutputTokens: 8192 };",
            "const options = { maxUses: 3 };",
            "dependencies.conversationHistory(articleId, 12);",
            "conversationHistory(articleId, 12);",
            'dependencies["conversationHistory"](articleId, 12);',
            "isStepCount(6);",
        ].map((code) => ({ code, errors: [{ messageId: "policy" }] })),
    }
);


test(
    "real config guards all history reads, summary request limits and connection validation",
    async () => {
        const eslint = new ESLint();
        const cases = [
            {
                file: "packages/server/src/infrastructure/assistant/ai-sdk-assistant-executor.ts",
                policy: "assistantConversationLimits.maxToolSteps",
                literal: "6",
                expected: 2,
            },
            {
                file: "packages/server/src/application/assistant/capabilities/execution/assistant-capability-loop.ts",
                policy: "assistantConversationLimits.maxHistoryMessages",
                literal: "12",
                expected: 2,
            },
            {
                file: "packages/server/src/application/assistant/capabilities/execution/assistant-capability-executor.ts",
                policy: "assistantConversationLimits.maxHistoryMessages",
                literal: "12",
                expected: 2,
            },
            {
                file: "packages/server/src/application/editorial/proposals/services/proposal-summary-service.ts",
                policy: "proposalSummaryLimits.maxChanges",
                literal: "50",
                expected: 1,
            },
            {
                file: "packages/server/src/application/settings/contracts/model-execution-policy-normalizer.ts",
                policy: "modelExecutionPolicyLimits.maxConnectionOverrides",
                literal: "100",
                expected: 1,
            },
            {
                file: "packages/shared/src/settings/model-execution-policy.ts",
                policy: "modelExecutionPolicyLimits.maxConnectionIdLength",
                literal: "200",
                expected: 1,
            },
        ];
        for (const { file, policy, literal, expected } of cases) {
            const source = readFileSync(file, "utf8");
            const regression = source.replaceAll(policy, literal);
            assert.notEqual(regression, source, file);
            const [clean] = await eslint.lintText(source, { filePath: file });
            assert.deepEqual(clean.messages.filter((message) => message.ruleId === ruleName), [], file);
            const [result] = await eslint.lintText(regression, { filePath: file });
            assert.equal(result.messages.filter((message) => message.ruleId === ruleName && message.severity === 2).length, expected, file);
        }
    }
);


test(
    "real production config rejects the original summary bounds",
    async () => {
        const eslint = new ESLint();
        const filePath = "packages/server/src/infrastructure/editorial/adapters/metadata/ai-sdk-proposal-summary-generator-adapter.ts";
        for (const code of ["z.string().max(240);", "text.slice(0, 6000);"]) {
            const [result] = await eslint.lintText(code, { filePath });
            assert.ok(result.messages.some((message) => message.ruleId === ruleName && message.severity === 2));
        }

        const config = await eslint.calculateConfigForFile(filePath);
        assert.equal(config.rules[ruleName][0], 2);
        const testConfig = await eslint.calculateConfigForFile(filePath.replace("/src/", "/tests/").replace(".ts", ".test.ts"));
        assert.equal(testConfig.rules[ruleName], undefined);
    }
);
