import assert from "node:assert/strict";
import test from "node:test";
import type { AssistantEvent } from "@skladno/shared";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import type { AssistantAgentRequest } from "../../../../src/application/assistant/agent/requests/assistant-agent-request.js";
import { AiSdkAssistantExecutor } from "../../../../src/infrastructure/assistant/ai-sdk-assistant-executor.js";
import { CapabilityFixtureEngine, FixtureEngine, withService } from "../editorial-integration.test-utils.js";


// Product scenarios: editorial-workflows.assistant-alternatives


function toolCall(toolName: string, input: Record<string, string>): ReadableStream<LanguageModelV3StreamPart> {
    return new ReadableStream(
        {
            start(controller) {
                controller.enqueue({ type: "tool-call", toolCallId: toolName, toolName, input: JSON.stringify(input) });
                controller.enqueue(
                    {
                        type: "finish",
                        finishReason: { unified: "tool-calls", raw: undefined },
                        usage: {
                            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                            outputTokens: { total: 1, text: 1, reasoning: 0 },
                        }
                    }
                );
                controller.close();
            }
        }
    );
}


class RoutedAlternativesEngine extends FixtureEngine {
    constructor(private readonly kind: string) {
        super([]);
    }


    async *streamAssistant(request: AssistantAgentRequest, signal: AbortSignal) {
        const model = new MockLanguageModelV3(
            {
                doStream: [
                    { stream: toolCall("find_capabilities", { query: "alternative titles opening paragraphs discussion prompts" }) },
                    { stream: toolCall("generate_alternatives", { type: this.kind }) },
                ]
            }
        );
        yield* new AiSdkAssistantExecutor({ languageModel: model, provider: "openai", storeResponses: false }).stream(request, signal);
    }
}


for (const kind of ["title", "opening", "discussion"] as const) {
    test(
        `chat generates ${kind} alternatives without accepting an edit`,
        async () => {
            const engine = new RoutedAlternativesEngine(kind);
            await withService(
                engine,
                async (_url, persistence, services) => {
                    const article = services.articles.createArticle({ title: "Original", content: "Original writing." });
                    services.styleCorpus.setRules("For alternatives, prefer a conversational style.");
                    services.styleCorpus.setArticleRules(article.id, "Keep this Article concise.");
                    const request = services.assistant.prepare(
                        {
                            kind: "new",
                            requestId: "alternatives",
                            articleId: article.id,
                            authorMessage: `Suggest alternative ${kind} wording`,
                            scope: { kind: "article", baseRevisionId: article.currentRevisionId }
                        }
                    );
                    const events: AssistantEvent[] = [];
                    for await (const event of services.assistant.stream(request, new AbortController().signal))
                        events.push(event);

                    const completed = events.find((event) => event.type === "completed");
                    assert.ok(completed?.type === "completed");
                    const alternatives = completed.result?.alternatives;
                    assert.ok(alternatives);
                    assert.equal(alternatives.kind, kind);
                    assert.deepEqual(alternatives.suggestions, ["One", "Two", "Three"]);
                    assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                    assert.equal(services.articles.getArticle(article.id)?.title, "Original");
                    assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(article.id).length, 0);
                    assert.ok(persistence.assistant.listMessages(article.id).some((message) => message.content?.includes("One")));
                    assert.deepEqual(
                        await services.articles.generateAlternatives(
                            article.id,
                            { kind, content: article.currentRevision.content, baseRevisionId: article.currentRevisionId }
                        ),
                        ["One", "Two", "Three"]
                    );
                },
                false,
                undefined,
                undefined,
                undefined,
                {
                    generate: async () => "Unused",
                    alternatives: async (input) => {
                        assert.equal(input.content, "Original writing.");
                        assert.equal(input.style?.globalRules, "For alternatives, prefer a conversational style.");
                        assert.equal(input.style?.articleRules, "Keep this Article concise.");
                        if (input.authorInstructions)
                            assert.equal(input.authorInstructions, `Suggest alternative ${kind} wording`);

                        return ["One", "Two", "Three"];
                    },
                }
            );
        }
    );
}


test(
    "failed alternative generation persists no suggestions or Article changes",
    async () => {
        const engine = new CapabilityFixtureEngine([], "generate_alternatives", { type: "title" });
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Original", content: "Original writing." });
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "failure",
                        articleId: article.id,
                        authorMessage: "Suggest titles",
                        scope: { kind: "article", baseRevisionId: article.currentRevisionId }
                    }
                );
                const events: AssistantEvent[] = [];
                await assert.rejects(
                    async () => {
                        for await (const event of services.assistant.stream(request, new AbortController().signal))
                            events.push(event);
                    }
                );
                assert.equal(events.some((event) => event.type === "completed"), false);
                assert.ok(persistence.assistant.listMessages(article.id).some((message) => message.status === "failed"));
                assert.equal(services.articles.getArticle(article.id)?.currentRevisionId, article.currentRevisionId);
                assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(article.id).length, 0);
            },
            false,
            undefined,
            undefined,
            undefined,
            {
                generate: async () => "Unused",
                alternatives: async () => {
                    throw new Error("Synthetic generation failure");
                },
            }
        );
    }
);


test(
    "late alternatives cannot complete against a changed Revision",
    async () => {
        let changeRevision = () => undefined;
        const engine = new CapabilityFixtureEngine([], "generate_alternatives", { type: "opening" });
        await withService(
            engine,
            async (_url, persistence, services) => {
                const article = services.articles.createArticle({ title: "Original", content: "Original writing." });
                changeRevision = () => {
                    services.articles.acceptProposal(article.id, { baseRevisionId: article.currentRevisionId, content: "Newer writing.", provenance: {} });
                };
                const request = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "stale",
                        articleId: article.id,
                        authorMessage: "Suggest openings",
                        scope: { kind: "article", baseRevisionId: article.currentRevisionId }
                    }
                );
                const events: AssistantEvent[] = [];
                await assert.rejects(
                    async () => {
                        for await (const event of services.assistant.stream(request, new AbortController().signal))
                            events.push(event);
                    },
                    { code: "revision_conflict" }
                );
                assert.equal(events.some((event) => event.type === "completed"), false);
                assert.equal(services.articles.getArticle(article.id)?.currentRevision.content, "Newer writing.");
                assert.equal(persistence.assistant.listMessages(article.id).some((message) => message.content?.includes("Unused suggestion")), false);
            },
            false,
            undefined,
            undefined,
            undefined,
            {
                generate: async () => "Unused",
                alternatives: async () => {
                    changeRevision();
                    return ["Unused suggestion"];
                },
            }
        );
    }
);
