import assert from "node:assert/strict";
import test from "node:test";
import { MockLanguageModelV3 } from "ai/test";
import type { LanguageModelV3StreamPart } from "@ai-sdk/provider";
import { AI_PROVIDER, type TelemetryEvent } from "@skladno/shared";

import { MODEL_EXECUTION_ERROR } from "../../../../../src/application/model-execution/errors/model-execution-errors.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../../../src/application/editorial/engine/events/editorial-engine-events.js";
import { createAssistantInstructions } from "../../../../../src/infrastructure/assistant/ai-sdk-assistant-executor.js";
import { AiSdkAssistantAgent as AiSdkAssistantExecutor } from "../../../../../src/infrastructure/assistant/ai-sdk-assistant-agent.js";


test(
    "Assistant distinguishes prepared translations from linked translation Articles before rejection",
    () => {
        const instructions = createAssistantInstructions({ instructions: [], skills: [], interfaceLocale: "en", scope: "article" });
        const serviceMessagesInterfacePattern = /service messages.*Interface locale en.*ordinary conversational answers.*language of the Author's question/s;
        assert.match(instructions, serviceMessagesInterfacePattern);
        const matchesAvailableSkillPattern = /requested Workspace task matches an available Skill, load that Skill before choosing capabilities/;
        assert.match(instructions, matchesAvailableSkillPattern);
        const inspectTranslationsFirstPattern = /inspect_translations first.*artifactId.*reject_translation.*never use inspect_linked_articles/s;
        assert.match(instructions, inspectTranslationsFirstPattern);
    }
);


test(
    "Assistant completes only after a successful final finish reason",
    async () => {
        for (const reason of ["length", "content-filter", "error", "other", "stop"] as const) {
            const telemetry: TelemetryEvent[] = [];
            const model = new MockLanguageModelV3(
                {
                    doStream: {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "text-start", id: "text" });
                                    controller.enqueue({ type: "text-delta", id: "text", delta: "Assistant answer" });
                                    controller.enqueue({ type: "text-end", id: "text" });
                                    controller.enqueue(
                                        {
                                            type: "finish",
                                            finishReason: { unified: reason, raw: undefined },
                                            usage: {
                                                inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                                                outputTokens: { total: 1, text: 1, reasoning: 0 },
                                            },
                                        }
                                    );
                                    controller.close();
                                },
                            }
                        ),
                    },
                }
            );
            const executor = new AiSdkAssistantExecutor(
                {
                    languageModel: model,
                    provider: AI_PROVIDER.OPENAI,
                    storeResponses: false,
                    telemetry: { beginCapture: () => (event) => telemetry.push(event) }
                }
            );
            const events: string[] = [];
            const consume = async () => {
                for await (const event of executor.streamAssistant(
                    {
                        message: "Hello",
                        article: "",
                        scope: "article",
                        instructions: [],
                        history: [],
                        skills: [],
                        tools: [{ capability: "find_capabilities", description: "Discover capabilities", input: "capability-query", execute: async () => [] }],
                    },
                    new AbortController().signal
                ))
                    events.push(event.type);
            };

            if (reason === "stop") {
                await consume();
                assert.deepEqual(events, [EDITORIAL_ENGINE_EVENT.TEXT_DELTA, EDITORIAL_ENGINE_EVENT.COMPLETED]);
            } else {
                await assert.rejects(consume(), { code: MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM }, reason);
                assert.deepEqual(events, [EDITORIAL_ENGINE_EVENT.TEXT_DELTA], reason);
                assert.ok(
                    telemetry.some(
                        (event) => event.kind === "ai_stage_finished" &&
                event.stage === "output_validation" && event.failure === "incomplete_stream"
                    )
                );
            }
        }
    }
);


test(
    "Assistant fails when an artifact tool fails instead of completing with the model's explanation",
    async () => {
        const telemetry: TelemetryEvent[] = [];
        const usage = {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 1, text: 1, reasoning: 0 },
        };
        const model = new MockLanguageModelV3(
            {
                doStream: [
                    {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue(
                                        {
                                            type: "tool-call",
                                            toolCallId: "translation",
                                            toolName: "translate",
                                            input: JSON.stringify({ targetLanguage: "Spanish" })
                                        }
                                    );
                                    controller.enqueue({ type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage });
                                    controller.close();
                                },
                            }
                        ),
                    },
                    {
                        stream: new ReadableStream<LanguageModelV3StreamPart>(
                            {
                                start(controller) {
                                    controller.enqueue({ type: "text-start", id: "text" });
                                    controller.enqueue({ type: "text-delta", id: "text", delta: "Translation failed." });
                                    controller.enqueue({ type: "text-end", id: "text" });
                                    controller.enqueue({ type: "finish", finishReason: { unified: "stop", raw: undefined }, usage });
                                    controller.close();
                                },
                            }
                        ),
                    },
                ],
            }
        );
        const executor = new AiSdkAssistantExecutor(
            {
                languageModel: model,
                provider: AI_PROVIDER.OPENAI,
                storeResponses: false,
                telemetry: { beginCapture: () => (event) => telemetry.push(event) }
            }
        );
        const events: string[] = [];
        const consume = async () => {
            for await (const event of executor.streamAssistant(
                {
                    message: "Translate to Spanish",
                    article: "Article",
                    scope: "article",
                    instructions: [],
                    history: [],
                    skills: [],
                    initialActiveCapabilities: ["translate"],

                    tools: [
                        {
                            capability: "translate",
                            description: "Prepare translation",
                            input: "target-language",
                            execute: async () => {
                                throw new Error("translation failed");
                            }
                        }
                    ],
                },
                new AbortController().signal
            ))
                events.push(event.type);
        };

        const translationFailedPattern = /translation failed/;
        await assert.rejects(consume(), { code: MODEL_EXECUTION_ERROR.PROVIDER });
        assert.deepEqual(events, []);
        assert.equal(model.doStreamCalls.length, 1, "A terminal tool failure must stop the model loop");
        assert.ok(telemetry.some((event) => event.kind === "ai_stage_finished" && event.stage === "tool_execution" && event.failure === "unknown"));
        assert.doesNotMatch(JSON.stringify(telemetry), translationFailedPattern);
    }
);


test(
    "loading Skill Creator keeps its creation capability available after discovery",
    async () => {
        const usage = {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 1, text: 1, reasoning: 0 },
        };
        const model = new MockLanguageModelV3(
            {
                doStream: [
                    { stream: createToolCallStream("load-skill", "load_skill", { id: "skill_creator" }, usage) },
                    { stream: createToolCallStream("discover", "find_capabilities", { query: "create a reusable skill" }, usage) },
                    {
                        stream: createToolCallStream(
                            "create-skill",
                            "create_author_skill",
                            {
                                skillId: "no-em-dashes",
                                skillMarkdown: "# No em dashes"
                            },
                            usage
                        )
                    },
                    { stream: createTextStream("Created the Skill.", usage) },
                ],
            }
        );
        let created = false;
        const events: string[] = [];
        const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });

        for await (const event of executor.streamAssistant(
            {
                message: "Create a reusable Skill without em dashes.",
                article: "",
                scope: "article",
                instructions: [],
                history: [],
                skills: [
                    {
                        id: "skill_creator",
                        name: "Skill Creator",
                        description: "Creates local Skills.",
                        instructions: "Use create_author_skill.",
                        capabilities: ["create_author_skill"]
                    }
                ],

                tools: [
                    {
                        capability: "find_capabilities",
                        description: "Discover capabilities",
                        input: "capability-query",
                        execute: async () => []
                    },
                    {
                        capability: "create_author_skill",
                        description: "Save a Skill",
                        input: "author-skill",
                        execute: async () => {
                            created = true;
                            return { skillId: "no-em-dashes" };
                        }
                    }
                ],
            },
            new AbortController().signal
        ))
            events.push(event.type);

        assert.equal(created, true);
        assert.deepEqual(events, [EDITORIAL_ENGINE_EVENT.TEXT_DELTA, EDITORIAL_ENGINE_EVENT.COMPLETED]);
        assert.deepEqual(
            model.doStreamCalls.map((call) => call.tools?.map((tool) => tool.name)),
            [
                ["find_capabilities", "load_skill"],
                ["find_capabilities", "create_author_skill", "load_skill"],
                ["find_capabilities", "create_author_skill", "load_skill"],
                ["find_capabilities", "create_author_skill", "load_skill"],
            ]
        );
    }
);


function createToolCallStream(
    id: string,
    toolName: string,
    input: Record<string,
        string>,
    usage: { inputTokens: { total: number;
        noCache: number;
        cacheRead: number;
        cacheWrite: number };
    outputTokens: { total: number;
        text: number;
        reasoning: number } }
) {
    return new ReadableStream<LanguageModelV3StreamPart>(
        {
            start(controller) {
                controller.enqueue({ type: "tool-call", toolCallId: id, toolName, input: JSON.stringify(input) });
                controller.enqueue({ type: "finish", finishReason: { unified: "tool-calls", raw: undefined }, usage });
                controller.close();
            },
        }
    );
}


function createTextStream(
    text: string,
    usage: { inputTokens: { total: number;
        noCache: number;
        cacheRead: number;
        cacheWrite: number };
    outputTokens: { total: number;
        text: number;
        reasoning: number } }
) {
    return new ReadableStream<LanguageModelV3StreamPart>(
        {
            start(controller) {
                controller.enqueue({ type: "text-start", id: "text" });
                controller.enqueue({ type: "text-delta", id: "text", delta: text });
                controller.enqueue({ type: "text-end", id: "text" });
                controller.enqueue({ type: "finish", finishReason: { unified: "stop", raw: undefined }, usage });
                controller.close();
            },
        }
    );
}


test(
    "all registered artifact capabilities end through the same completion gate",
    async () => {
        const usage = {
            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
            outputTokens: { total: 1, text: 1, reasoning: 0 },
        };
        const candidates = [
            { capability: "generate_proposal", input: "proposal-operation" },
            { capability: "fact_check", input: "none" },
            { capability: "style_review", input: "none" },
            { capability: "translate", input: "target-language" },
        ] as const;
        for (const candidate of candidates) {
            const input: Record<string, string> = {};
            if (candidate.input === "proposal-operation")
                input.operation = "flow_revision";

            if (candidate.input === "target-language")
                input.targetLanguage = "Spanish";

            const model = new MockLanguageModelV3({ doStream: { stream: createToolCallStream("artifact", candidate.capability, input, usage) } });
            const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
            const events = [];
            let executed = false;
            for await (const event of executor.streamAssistant(
                {
                    message: "Prepare the requested artifact.",
                    article: "",
                    scope: "article",
                    instructions: [],
                    history: [],
                    skills: [],
                    initialActiveCapabilities: [candidate.capability],

                    tools: [
                        {
                            ...candidate,
                            execution: "artifact",
                            description: "Prepare the artifact",
                            execute: async () => {
                                executed = true;
                                return { status: "prepared" };
                            }
                        }
                    ],
                },
                new AbortController().signal
            ))
                events.push(event);

            assert.equal(executed, true, candidate.capability);
            assert.deepEqual(events.map((event) => event.type), ["completed"], candidate.capability);
            assert.equal(model.doStreamCalls.length, 1, candidate.capability);
        }
    }
);


test(
    "a completed artifact cannot hide a malformed sibling tool call",
    async () => {
        const model = new MockLanguageModelV3(
            {
                doStream: {
                    stream: new ReadableStream<LanguageModelV3StreamPart>(
                        {
                            start(controller) {
                                controller.enqueue(
                                    {
                                        type: "tool-call",
                                        toolCallId: "valid",
                                        toolName: "generate_proposal",
                                        input: JSON
                                            .stringify({ operation: "flow_revision" })
                                    }
                                );
                                controller.enqueue(
                                    {
                                        type: "tool-call",
                                        toolCallId: "invalid",
                                        toolName: "generate_proposal",
                                        input: JSON
                                            .stringify({ operation: "unregistered" })
                                    }
                                );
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
                    )
                }
            }
        );
        const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
        const events: string[] = [];
        await assert.rejects(
            async () => {
                for await (const event of executor.streamAssistant(
                    {
                        message: "Improve clarity",
                        article: "",
                        scope: "article",
                        instructions: [],
                        history: [],
                        skills: [],
                        initialActiveCapabilities: ["generate_proposal"],

                        tools: [
                            {
                                capability: "generate_proposal",
                                execution: "artifact",
                                input: "proposal-operation",
                                description: "Prepare Proposal",
                                execute: async () => ({ status: "prepared" })
                            }
                        ],

                    },
                    new AbortController().signal
                ))
                    events.push(event.type);
            },
            { code: MODEL_EXECUTION_ERROR.INVALID_OUTPUT }
        );
        assert.deepEqual(events, []);
    }
);


test(
    "a completed artifact still requires a successful orchestration finish reason",
    async () => {
        const model = new MockLanguageModelV3(
            {
                doStream: {
                    stream: new ReadableStream<LanguageModelV3StreamPart>(
                        {
                            start(controller) {
                                controller.enqueue({ type: "tool-call", toolCallId: "artifact", toolName: "fact_check", input: "{}" });
                                controller.enqueue(
                                    {
                                        type: "finish",
                                        finishReason: { unified: "length", raw: undefined },
                                        usage: {
                                            inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
                                            outputTokens: { total: 1, text: 1, reasoning: 0 },
                                        }
                                    }
                                );
                                controller.close();
                            }
                        }
                    )
                }
            }
        );
        const executor = new AiSdkAssistantExecutor({ languageModel: model, provider: AI_PROVIDER.OPENAI, storeResponses: false });
        await assert.rejects(
            async () => {
                for await (const event of executor.streamAssistant(
                    {
                        message: "Check facts",
                        article: "",
                        scope: "article",
                        instructions: [],
                        history: [],
                        skills: [],
                        initialActiveCapabilities: ["fact_check"],
                        tools: [
                            {
                                capability: "fact_check",
                                execution: "artifact",
                                input: "none",
                                description: "Check facts",
                                execute: async () => ({ status: "prepared" })
                            }
                        ],

                    },
                    new AbortController().signal
                ))
                    assert.notEqual(event.type, "completed");
            },
            { code: MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM }
        );
    }
);
