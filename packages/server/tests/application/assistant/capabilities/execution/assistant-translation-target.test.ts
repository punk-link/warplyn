import assert from "node:assert/strict";
import test from "node:test";
import { BUILT_IN_SKILL } from "@skladno/shared";
import { AssistantCapabilityLoop } from "../../../../../src/application/assistant/capabilities/execution/assistant-capability-loop.js";
import { editorialCapabilityDefinitions } from "../../../../../src/application/assistant/capabilities/definitions/editorial-capability-registry.js";
import { AssistantSkillCatalog } from "../../../../../src/application/skills/contracts/index.js";
import { builtInSkillSource } from "../../../../../src/infrastructure/skills/built-in/built-in-skill-source.js";
import type { PreparedAssistantRequest } from "../../../../../src/application/assistant/requests/preparation/prepared-assistant-request.js";
import type { AssistantAgentRequest } from "../../../../../src/application/assistant/agent/requests/assistant-agent-request.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../../../src/application/editorial/engine/events/editorial-engine-events.js";


test(
    "each translation request binds its explicit language even when the model chooses another",
    async () => {
        const languages: (string | undefined)[] = [];
        const engine = {
            async *stream() {
                return;
            },
            async *streamConversation() {
                return;
            },
            async *streamAssistant(request: AssistantAgentRequest, signal: AbortSignal) {
                const language = request.instructions.find((instruction) => typeof instruction !== "string" && instruction.kind === "target-language");
                assert.deepEqual(language, { kind: "target-language", language: "German" });
                const tool = request.tools.find((candidate) => candidate.capability === "translate");
                assert.ok(tool);
                await tool.execute({ targetLanguage: "Spanish" }, signal);
                yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "assistant", text: "Done" } as const;
            },
        };
        const request: PreparedAssistantRequest = {
            kind: "new",
            requestId: "request",
            articleId: "article",
            authorMessage: "",
            targetLanguage: "German",
            scope: { kind: "article", baseRevisionId: "revision" },
            article: { content: "Source", title: "Title" },
            resolvedSkillId: BUILT_IN_SKILL.TRANSLATION,
            execution: { agent: engine, usesCapabilityLoop: true, capabilityActivities: [], pendingActions: [], authorizedActions: [] },
        };
        const loop = new AssistantCapabilityLoop(
            {
                assistant: { setExecution: () => undefined, resolveRequest: () => undefined },
                engines: { resolveAssistantActionIntentVerifier: () => ({ verify: async () => false, verifyCapability: async () => true }) },
                capabilities: {
                    generateAlternatives: async () => {
                        throw new Error("Unexpected alternatives generation");
                    },
                    getDefinitions: () => editorialCapabilityDefinitions.filter((definition) => definition.id === "translate"),
                    discover: () => [],
                    read: () => undefined,
                    executeAction: () => ({ items: [], rules: "", status: "empty" }),
                    stream: async function* (context) {
                        languages.push(context.article.targetLanguage);
                        yield {
                            type: EDITORIAL_ENGINE_EVENT.COMPLETED,
                            responseId: "translation",
                            text: "Übersetzung",
                            translation: {
                                targetLanguage: "German",
                                protectedSpans: []
                            }
                        } as const;
                    },
                },
                skills: new AssistantSkillCatalog([builtInSkillSource]),
                conversationHistory: () => [],
            }
        );
        for await (const event of loop.stream(request, new AbortController().signal))
            assert.ok(event);

        assert.deepEqual(languages, ["German"]);
    }
);
