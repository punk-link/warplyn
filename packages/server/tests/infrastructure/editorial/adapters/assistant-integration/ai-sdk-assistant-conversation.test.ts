import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { AI_PROVIDER } from "@skladno/shared";
import { createAssistantConversationPrompt } from "../../../../../src/infrastructure/assistant/ai-sdk-assistant.js";
import { AiSdkAssistantExecutor, createAssistantInstructions } from "../../../../../src/infrastructure/assistant/ai-sdk-assistant-executor.js";


// Product scenarios: editorial-workflows.assistant-local-context-routing
test(
    "conversational advice and chat formatting do not require discovery or implicit Skill loading",
    () => {
        const instructions = createAssistantInstructions({ instructions: [], skills: [], scope: "article" });
        const directAnswerPattern = /general writing advice.*answer directly/s;
        const noDiscoveryPattern = /Do not call find_capabilities or load_skill.*no Workspace data or operation.*no Skill was explicitly selected/s;
        const historyPriorityPattern = /earlier messages.*supplied conversation history.*answer directly without tools/s;
        assert.match(instructions, directAnswerPattern);
        assert.match(instructions, noDiscoveryPattern);
        assert.match(instructions, historyPriorityPattern);
    }
);


test(
    "tool-accessible Article context is available rather than absent, without reading it eagerly",
    () => {
        let reads = 0;
        const prompt = createAssistantConversationPrompt(
            {
                article: "",
                scope: "article",
                history: [],
                message: "What does the writing here mean?",
                tools: [
                    {
                        capability: "inspect_article",
                        description: "Read current Article",
                        input: "none",
                        execute: async () => {
                            reads++;
                            return "PRIVATE_ARTICLE_CONTENT";
                        }
                    }
                ]
            }
        );
        const availablePattern = /current Article is available through inspect_article.*not been read yet/s;
        const serialized = JSON.stringify(prompt);
        assert.match(serialized, availablePattern);
        assert(!serialized.includes("No Article context was provided") && !serialized.includes("PRIVATE_ARTICLE_CONTENT"));
        assert.equal(reads, 0);
        assert(serialized.includes("not a request to read the Article"));
        assert(serialized.includes("supplied conversation history"));
        const selection = createAssistantConversationPrompt({ article: "", scope: "selection", history: [], message: "Explain this selection." });
        assert(JSON.stringify(selection).includes("read_selection"));
        assert(!JSON.stringify(selection).includes("inspect_article"));
    }
);


function stream(parts: LanguageModelV3StreamPart[], finish: "stop" | "tool-calls") {
    const stream = new ReadableStream<LanguageModelV3StreamPart>(
        {
            start(controller) {
                for (const part of parts)
                    controller.enqueue(part);

                controller.enqueue(
                    {
                        type: "finish",
                        finishReason: { unified: finish, raw: undefined },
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

    return {
        stream: stream
    };
}


test(
    "paraphrased Article questions discover, read, and answer using the read result",
    async () => {
        const article = "The ledger is a shared repair log.";
        const model = new MockLanguageModelV3(
            {
                doStream: [
                    stream(
                        [
                            {
                                type: "tool-call",
                                toolCallId: "discover",
                                toolName: "find_capabilities",
                                input: '{"query":"read the current writing"}'
                            }
                        ],
                        "tool-calls"
                    ),
                    stream([{ type: "tool-call", toolCallId: "read", toolName: "inspect_article", input: "{}" }], "tool-calls"),
                    stream(
                        [
                            { type: "text-start", id: "answer" },
                            { type: "text-delta", id: "answer", delta: "A shared repair log." },
                            { type: "text-end", id: "answer" }
                        ],
                        "stop"
                    ),
                ]
            }
        );
        const calls: string[] = [];
        const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
        const events = [];
        for await (const event of executor.stream(
            {
                article: "",
                scope: "article",
                history: [],
                skills: [],
                instructions: [],
                message: "Look at the writing here. What sort of log are we talking about?",
                tools: [
                    {
                        capability: "find_capabilities",
                        description: "Discover capabilities",
                        input: "capability-query",
                        execute: async () => {
                            calls.push("discover");
                            return [{ capability: "inspect_article" }];
                        }
                    },
                    {
                        capability: "inspect_article",
                        description: "Read current Article",
                        input: "none",
                        execute: async () => {
                            calls.push("read");
                            return article;
                        }
                    },
                ]
            },
            new AbortController().signal
        ))
            events.push(event);

        assert.deepEqual(calls, ["discover", "read"]);
        assert.equal(events.at(-1)?.type, "completed");
        assert(!JSON.stringify(model.doStreamCalls[0].prompt).includes(article));
        assert(JSON.stringify(model.doStreamCalls.at(-1)?.prompt).includes(article));
    }
);
