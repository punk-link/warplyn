import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { ESLint, RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../../eslint-rules/no-hardcoded-model-prose.mjs";


const ruleName = "project-style/no-hardcoded-model-prose";
const tester = new RuleTester({ languageOptions: { parser: tseslint.parser } });


tester.run(
    ruleName,
    rule,
    {
        valid: [
            'request.system = runtimePolicy; request.prompt = "assistant.routing";',
            'logger.error({ description: "None" }); const classification = { description: "Unspecified" };',
            'const request = { prompt: JSON.stringify({ category: "None" }), tools: { read: { inputSchema: z.enum(["None", "Unspecified"]) } } };',
            'const schema = z.string().meta({ description: source.render("editorial.schema-title", {}).text, id: "title" });',
            'const request = { system: source.render("assistant.routing", variables).text };',
            'const request = { prompt: JSON.stringify({ writing: input.article, language: "Brazilian Portuguese" }) };',
            'const message = { role: "user", content: input.article };',
            "const request = { system: `${policy}\n\n${guidance}` };",
            'const request = { system: "assistant.routing" };',
            'const classification = ["This is classification data.", "Another training example."];',
            'throw new Error("Missing Article selection.");',
            'logger.error("The model request failed.");',
            'logger.error({ description: "The model request failed." });',
            'const classification = { description: "A category of supported product outcomes." };',
            `const request = { tools: { read: tool({
                description: source.render("assistant.tool.read-selection", {}).text,
                inputSchema: z.enum(["short answer", "long answer"]),
                execute: () => logger.error({ description: "The request failed." })
            }) } };`,
            'const authorMessage = database.prepare("SELECT content FROM assistant_messages").get();',
            "function getFailureMessage() { return /not found|no longer exists/; }",
            'const rows = database.prepare("SELECT content FROM assistant_messages").all(); const messages = rows.map(mapMessage); const data = { messages };',
            'function createPrompt(input) { return input.messages.map(message => { if (!message) throw new Error("Missing message."); return message; }); }',
            'function createPrompt(input) { if (!input) throw new Error("Missing input."); return input.article; }',
            'const request = { system: condition === "some classification value" ? policy : guidance };',
            'const data = { name: "A classification name", id: "classification.id" }; const request = { prompt: data.id };',
            'const schema = z.enum(["positive", "negative"]).describe(source.render("editorial.schema-title", {}).text);',
        ],
        invalid: [
            invalid('request.system = "Preserve every URL.";'),
            invalid('request["prompt"] = "Preserve every URL.";'),
            invalid('request.instructions += "Preserve every URL.";'),
            invalid('request.authorGuidance ||= "Preserve every URL.";'),
            invalid('const x = z.string().meta({ description: "Preserve every URL." });'),
            invalid('const msg = { role: "user", content: "None" };'),
            invalid('const x = { prompt: input || "None" };'),
            invalid('function buildPrompt(input) { return input || "Unspecified"; }'),
            invalid('const request = { system: "Be concise." };'),
            invalid("const request = { prompt: `Rewrite the following text: ${article}` };"),
            invalid('const messages = [{ role: "user", content: "Keep all claims." }];'),
            invalid('const tools = { tool: { description: "Read the current selection." } };'),
            invalid('const entry = tool({ description: "Read the current selection." });'),
            invalid('const schema = { type: "string", description: "A short title." };'),
            invalid('const schema = z.string().describe("A short title.");'),
            invalid('const text = "Preserve every URL."; const alias = text; const request = { system: alias };'),
            invalid('let text = data; text = "Preserve every URL."; const request = { system: text };'),
            invalid('const text = ["Preserve every URL.", data].join("\\n"); const request = { system: text };'),
            invalid('function build() { return "Preserve every URL."; } const request = { system: build() };'),
            invalid('const build = () => "Preserve every URL."; const request = { prompt: build() };'),
            invalid('const policy = { text: "Preserve every URL." }; const request = { system: policy.text };'),
            invalid('const pieces = []; pieces.push("Preserve every URL."); const request = { system: pieces.join("\\n") };'),
            invalid('function createPrompt(input) { return input.text || "No additional instructions."; }'),
            invalid('const createPrompt = (input) => "Rewrite carefully: " + input.text;'),
            invalid('function createSystemMessage() { return "Preserve every URL."; }'),
            invalid('const authorGuidance = "{{authorGuidance}}";'),
            invalid('const request = { messages: [{ role, content: "Preserve every URL." }] };'),
            invalid('const pieces = ["Preserve every URL."]; const request = { system: pieces[0] };'),
            invalid('function build() { return { text: "Preserve every URL." }; } const request = { prompt: build().text };'),
            invalid('function build() { return { text: "Preserve every URL." }; } const result = build(); const request = { prompt: result.text };'),
            invalid('const request = { system: source.render("Preserve every URL.", {}).text };'),
            invalid('const request = { system: new Error("Preserve every URL.").message };'),
            invalid(
                `const message = {
                role: "user",
                content: source.render("editorial.author-guidance", { guidance: input || "No additional guidance." }).text
            };`
            ),
            invalid('const authorGuidance = input.authorContext.trim() || "(none)";'),
            invalid("function createPrompt(input) { const authorGuidance = input.authorContext.trim(); return `Author guidance:\n${authorGuidance}`; }"),
        ],
    }
);


function invalid(code) {
    return { code, errors: [{ messageId: "asset" }] };
}


test(
    "production config catches assignment, schema metadata and registered one-word fallback regressions",
    async () => {
        const eslint = new ESLint();
        const filePath = "packages/server/src/application/editorial/prompts/workflow-prompt.ts";
        for (const code of [
            'request.system = "Preserve every URL.";',
            'request.prompt = "Preserve every URL.";',
            'request.instructions = "Preserve every URL.";',
            'request.authorGuidance = "Preserve every URL.";',
            'const x = z.string().meta({ description: "Preserve every URL." });',
            'const msg = { role: "user", content: "None" };',
            'const x = { prompt: input || "None" };',
            'function buildPrompt(input) { return input || "Unspecified"; }',
        ]) {
            const [result] = await eslint.lintText(code, { filePath });
            assert.ok(result.messages.some((message) => message.ruleId === ruleName && message.severity === 2), code);
        }
    }
);


test(
    "production ESLint config blocks the original workflow Author guidance regression",
    async () => {
        const eslint = new ESLint();
        const filePath = "packages/server/src/application/editorial/prompts/workflow-prompt.ts";
        const source = readFileSync(filePath, "utf8");
        const regression = source.replace(
            'instructions.render("editorial.no-author-guidance", {}).text',
            '"No additional Author guidance."',
        );
        assert.notEqual(regression, source);
        const [result] = await eslint.lintText(regression, { filePath });
        assert.ok(result.messages.some((message) => message.ruleId === ruleName && message.severity === 2));
        const [clean] = await eslint.lintText(source, { filePath });
        assert.deepEqual(clean.messages.filter((message) => message.ruleId === ruleName), []);
        const config = await eslint.calculateConfigForFile(filePath);
        assert.equal(config.rules[ruleName][0], 2);
        const testConfig = await eslint.calculateConfigForFile("packages/server/tests/application/editorial/prompts/workflow-prompt.test.ts");
        assert.equal(testConfig.rules[ruleName], undefined);
    }
);
