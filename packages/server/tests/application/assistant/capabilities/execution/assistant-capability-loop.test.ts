import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { BUILT_IN_SKILL, type AssistantSkillReference, type AssistantSkillSummary } from "@skladno/shared";

import { AssistantCapabilityLoop } from "../../../../../src/application/assistant/capabilities/execution/assistant-capability-loop.js";
import { editorialCapabilityDefinitions } from "../../../../../src/application/assistant/capabilities/definitions/editorial-capability-registry.js";
import { AssistantSkillCatalog } from "../../../../../src/application/skills/contracts/index.js";
import type { AssistantSkillSource } from "../../../../../src/application/skills/contracts/index.js";
import { builtInSkillSource } from "../../../../../src/infrastructure/skills/built-in/built-in-skill-source.js";
import type { PreparedAssistantRequest } from "../../../../../src/application/assistant/requests/preparation/prepared-assistant-request.js";
import type { AssistantAgentRequest } from "../../../../../src/application/assistant/agent/requests/assistant-agent-request.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../../../src/application/editorial/engine/events/editorial-engine-events.js";
import { AuthorSkillService } from "../../../../../src/application/skills/contracts/index.js";
import { FileAssistantSkillSource } from "../../../../../src/infrastructure/skills/packages/file-assistant-skill-source.js";
import { SkillRevisionStore } from "../../../../../src/infrastructure/skills/recovery/skill-revision-store.js";
import { formatSelectionContext } from "../../../../../src/application/capabilities/contracts/selection-context.js";
import { authorizeAssistantAction } from "../../../../../src/application/assistant/capabilities/execution/assistant-action-authorization.js";


test(
    "Assistant execution loads Skills from its catalog",
    async () => {
        const reference: AssistantSkillReference = { source: "built-in", id: BUILT_IN_SKILL.FLOW_AND_CLARITY, version: "test" };
        const summary: AssistantSkillSummary = { reference, name: "Catalog Skill", description: "Loaded from the catalog." };
        const source: AssistantSkillSource = {
            id: "built-in",
            summaries: () => [summary],
            load: (candidate) => candidate === reference ? { ...summary, instructions: "Catalog instructions." } : undefined,
        };
        let received: AssistantAgentRequest | undefined;
        const engine = {
            async *stream() {
                return;
            },
            async *streamConversation() {
                return;
            },
            async *streamAssistant(request: AssistantAgentRequest) {
                received = request;
                return;
            },
        };
        const request: PreparedAssistantRequest = {
            kind: "new",
            requestId: "request",
            articleId: "article",
            authorMessage: "Improve this.",
            scope: { kind: "article", baseRevisionId: "revision" },
            article: { content: "Article", title: "Title" },
            resolvedSkillId: BUILT_IN_SKILL.FLOW_AND_CLARITY,
            editMode: "direct",
            execution: {
                operation: "flow_revision",
                agent: engine,
                usesCapabilityLoop: true,
                capabilityActivities: [],
                pendingActions: [],
                authorizedActions: []
            },

        };
        const loop = new AssistantCapabilityLoop(
            {
                assistant: { setExecution: () => undefined, resolveRequest: () => undefined },
                engines: { resolveAssistantActionIntentVerifier: () => ({ verify: async () => false, verifyCapability: async () => true }) },
                capabilities: {
                    generateAlternatives: async () => {
                        throw new Error("Unexpected alternatives generation");
                    },
                    getDefinitions: () => [],
                    discover: () => [],
                    read: () => undefined,
                    executeAction: () => ({ items: [], rules: "", status: "empty" }),
                    stream: async function* () {
                        return;
                    },
                },
                skills: new AssistantSkillCatalog([source]),
                conversationHistory: () => [],
            }
        );

        for await (const event of loop.stream(request, new AbortController().signal))
            assert.equal(event.type, EDITORIAL_ENGINE_EVENT.COMPLETED);

        const catalogInstructionsPattern = /Catalog instructions/;
        assert.match(JSON.stringify(received?.instructions[0]), catalogInstructionsPattern);
        const operationFlowRevisionPattern = /"operation":"flow_revision"/;
        assert.match(JSON.stringify(received?.instructions[0]).replaceAll('\\"', '"'), operationFlowRevisionPattern);
        assert.deepEqual(received?.skills.map((skill) => skill.name), ["Catalog Skill"]);
        assert.ok(received?.instructions.some((guidance) => typeof guidance !== "string" && guidance.kind === "edit-mode" && guidance.mode === "direct"));
        const history = [{ role: "assistant", content: "Suggested title: A clearer title" }] satisfies
        Parameters<typeof authorizeAssistantAction>[5];
        request.authorMessage = "Ok, apply it";
        let verified = false;
        const authorization = await authorizeAssistantAction(
            {
                resolveAssistantActionIntentVerifier: () => ({
                    verifyCapability: async () => true,
                    verify: async (message, action, input, _signal, context) => {
                        assert.equal(message, "Ok, apply it");
                        assert.deepEqual(context, history);
                        assert.equal(action, "rename_article");
                        assert.deepEqual(input, { title: "A clearer title" });
                        verified = true;

                        return false;
                    },
                })
            },
            request,
            "rename_article",
            { title: "A clearer title" },
            new AbortController().signal,
            history
        );
        assert.equal(verified, true);
        assert.equal(authorization.ok, false);
    }
);


test(
    "streams extracted Fact Check claims while the capability is still running",
    async () => {
        let finishResearch: () => void = () => undefined;
        const research = new Promise<void>(
            (resolve) => {
                finishResearch = resolve;
            }
        );
        const engine = {
            async *stream() {
                return;
            },
            async *streamConversation() {
                return;
            },
            async *streamAssistant(request: AssistantAgentRequest) {
                const factCheck = request.tools.find((tool) => tool.capability === "fact_check");
                assert.ok(factCheck);
                await factCheck.execute({}, new AbortController().signal);
                yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "assistant", text: "Done" } as const;
            },
        };
        const request: PreparedAssistantRequest = {
            kind: "new",
            requestId: "request",
            articleId: "article",
            authorMessage: "Check facts",
            scope: { kind: "article", baseRevisionId: "revision" },
            article: { content: "Article", title: "Title" },
            resolvedSkillId: BUILT_IN_SKILL.FACT_CHECKING,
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
                    getDefinitions: () => editorialCapabilityDefinitions.filter((definition) => definition.id === "fact_check"),
                    discover: () => [],
                    read: () => undefined,
                    executeAction: () => ({ items: [], rules: "", status: "empty" }),
                    stream: async function* () {
                        yield {
                            type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS,
                            tool: "claim_extraction",
                            status: "completed",
                            claims: [
                                {
                                    claim: "First claim",
                                    checked: false
                                }
                            ]
                        } as const;
                        await research;
                        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "checked", text: "", factCheck: { findings: [] } } as const;
                    },
                },
                skills: new AssistantSkillCatalog([builtInSkillSource]),
                conversationHistory: () => [],
            }
        );
        const stream = loop.stream(request, new AbortController().signal)[Symbol.asyncIterator]();
        const started = await stream.next();
        assert.equal(started.value?.type, EDITORIAL_ENGINE_EVENT.TOOL_STATUS);
        if (started.value?.type === EDITORIAL_ENGINE_EVENT.TOOL_STATUS)
            assert.equal(started.value.status, "started");

        const preview = await stream.next();
        assert.equal(preview.value?.type, EDITORIAL_ENGINE_EVENT.TOOL_STATUS);
        if (preview.value?.type === EDITORIAL_ENGINE_EVENT.TOOL_STATUS)
            assert.deepEqual(preview.value.claims, [{ claim: "First claim", checked: false }]);

        finishResearch();
        const completed = await stream.next();
        assert.equal(completed.value?.type, EDITORIAL_ENGINE_EVENT.TOOL_STATUS);
        if (completed.value?.type === EDITORIAL_ENGINE_EVENT.TOOL_STATUS)
            assert.equal(completed.value.status, "completed");

        assert.equal((await stream.next()).value?.type, EDITORIAL_ENGINE_EVENT.COMPLETED);
    }
);


test(
    "an Author Skill inspects the current Article before following its instructions",
    async () => {
        const reference: AssistantSkillReference = { source: "author", id: "no-em-dashes", version: "test" };
        const summary: AssistantSkillSummary = { reference, name: "No em dashes", description: "Rephrase without em dashes." };
        const source: AssistantSkillSource = {
            id: "author",
            summaries: () => [summary],
            load: (candidate) => candidate === reference ? { ...summary, instructions: "Rephrase without em dashes." } : undefined,
        };
        let proposalAuthorContext = "";
        const engine = {
            async *stream() {
                return;
            },
            async *streamConversation() {
                return;
            },
            async *streamAssistant(modelRequest: AssistantAgentRequest) {
                assert.equal(modelRequest.article, "");
                assert.deepEqual(modelRequest.initialActiveCapabilities, ["inspect_article", "generate_proposal"]);
                const inspect = modelRequest.tools.find((tool) => tool.capability === "inspect_article");
                assert.ok(inspect);
                assert.deepEqual(await inspect.execute({}, new AbortController().signal), { content: "Article" });
                const proposal = modelRequest.tools.find((tool) => tool.capability === "generate_proposal");
                assert.ok(proposal);
                await proposal.execute({ operation: "flow_revision" }, new AbortController().signal);
                yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "response", text: "Rephrased without em dashes." } as const;
            },
        };
        const request: PreparedAssistantRequest = {
            kind: "new",
            requestId: "request",
            articleId: "article",
            authorMessage: "",
            scope: { kind: "article", baseRevisionId: "revision" },
            article: { content: "Article", title: "Title" },
            resolvedSkillId: reference.id,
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
                    getDefinitions: () => [
                        {
                            id: "inspect_article",
                            execution: "read",
                            allowedContext: "article",
                            input: "none",
                            result: "article",
                            retry: "transient-read",
                            activity: "article"
                        },
                        {
                            id: "generate_proposal",
                            execution: "artifact",
                            allowedContext: "article",
                            selectionCompatible: true,
                            input: "proposal-operation",
                            result: "proposal",
                            retry: "never",
                            activity: "prepareProposal"
                        },
                    ],
                    discover: () => [],
                    read: () => ({ content: "Article" }),
                    executeAction: () => ({ items: [], rules: "", status: "empty" }),
                    stream: async function* (input) {
                        proposalAuthorContext = input.editorial.skill?.instructions ?? "";
                        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "proposal", text: "Rephrased without em dashes." } as const;
                    },
                },
                skills: new AssistantSkillCatalog([source]),
                conversationHistory: () => [],
            }
        );

        const events = [];
        for await (const event of loop.stream(request, new AbortController().signal))
            events.push(event);

        assert.equal(events.at(-1)?.type, EDITORIAL_ENGINE_EVENT.COMPLETED);
        assert.equal(events.filter((event) => event.type === EDITORIAL_ENGINE_EVENT.TOOL_STATUS).length, 4);

        assert.equal(request.execution.completedCapability, "generate_proposal");
        assert.equal(proposalAuthorContext, "Rephrase without em dashes.");
    }
);


test(
    "an Author Skill prepares a Proposal from only the selected text",
    async () => {
        const reference: AssistantSkillReference = { source: "author", id: "no-em-dashes", version: "test" };
        const summary: AssistantSkillSummary = { reference, name: "No em dashes", description: "Rephrase without em dashes." };
        const source: AssistantSkillSource = {
            id: "author",
            summaries: () => [summary],
            load: (candidate) => candidate === reference ? { ...summary, instructions: "Rephrase without em dashes." } : undefined,
        };
        let streamInput: {
            article: { content?: string; selection?: boolean; selectionContext?: { preceding: string; following: string } };
            editorial: { authorContext: string; skill?: { instructions: string } };
        } | undefined;
        const engine = {
            async *stream() {
                return;
            },
            async *streamConversation() {
                return;
            },
            async *streamAssistant(modelRequest: AssistantAgentRequest) {
                assert.deepEqual(modelRequest.initialActiveCapabilities, ["generate_proposal"]);
                assert.equal(modelRequest.article, "");
                assert.equal(modelRequest.selectionContext, undefined);
                const read = modelRequest.tools.find((tool) => tool.capability === "read_selection");
                assert.ok(read);
                const result = await read.execute({}, new AbortController().signal);
                assert.deepEqual(
                    result,
                    {
                        selectedSource: "selected",
                        readOnlyContext: formatSelectionContext({ preceding: "before ", following: " after" }),
                    }
                );
                const proposal = modelRequest.tools.find((tool) => tool.capability === "generate_proposal");
                assert.ok(proposal);
                await proposal.execute({ operation: "flow_revision" }, new AbortController().signal);
                yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "response", text: "Rephrased selection." } as const;
            },
        };
        const request: PreparedAssistantRequest = {
            kind: "new",
            requestId: "request",
            articleId: "article",
            authorMessage: "",
            scope: { kind: "selection", baseRevisionId: "revision", startOffset: 7, endOffset: 15 },
            article: { content: "before selected after", title: "Title" },
            resolvedSkillId: reference.id,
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
                    getDefinitions: () => [
                        {
                            id: "generate_proposal",
                            execution: "artifact",
                            allowedContext: "article",
                            selectionCompatible: true,
                            input: "proposal-operation",
                            result: "proposal",
                            retry: "never",
                            activity: "prepareProposal"
                        }
                    ],
                    discover: () => [],
                    read: () => undefined,
                    executeAction: () => ({ items: [], rules: "", status: "empty" }),
                    stream: async function* (input) {
                        streamInput = input;
                        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "proposal", text: "Rephrased selection." } as const;
                    },
                },
                skills: new AssistantSkillCatalog([source]),
                conversationHistory: () => [],
            }
        );

        const events = [];
        for await (const event of loop.stream(request, new AbortController().signal))
            events.push(event);

        assert.equal(events.at(-1)?.type, EDITORIAL_ENGINE_EVENT.COMPLETED);
        assert.equal(events.filter((event) => event.type === EDITORIAL_ENGINE_EVENT.TOOL_STATUS).length, 2);

        assert.equal(streamInput?.article.content, "selected");
        assert.equal(streamInput?.article.selection, true);
        assert.deepEqual(streamInput?.article.selectionContext, { preceding: "before ", following: " after" });
        assert.equal(streamInput?.editorial.authorContext, "");
        assert.equal(streamInput?.editorial.skill?.instructions, "Rephrase without em dashes.");
    }
);


test(
    "an Author Skill cannot complete as chat instead of a Proposal",
    async () => {
        const engine = {
            async *stream() {
                return;
            },
            async *streamConversation() {
                return;
            },
            async *streamAssistant() {
                yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "response", text: "Generated content in chat" } as const;
            },
        };
        const request: PreparedAssistantRequest = {
            kind: "new",
            requestId: "request",
            articleId: "article",
            authorMessage: "Prepare this.",
            scope: { kind: "article", baseRevisionId: "revision" },
            article: { content: "Article", title: "Title" },
            resolvedSkillId: "no-em-dashes",
            execution: { agent: engine, usesCapabilityLoop: true, capabilityActivities: [], pendingActions: [], authorizedActions: [] },
        };
        const loop = new AssistantCapabilityLoop(
            {
                assistant: { setExecution: () => undefined, resolveRequest: () => undefined },
                engines: {},
                capabilities: {
                    generateAlternatives: async () => {
                        throw new Error("Unexpected alternatives generation");
                    },
                    getDefinitions: () => [],
                    discover: () => [],
                    read: () => undefined,
                    executeAction: () => ({ items: [], rules: "", status: "empty" }),
                    stream: async function* () {
                        return;
                    },
                },
                skills: new AssistantSkillCatalog([]),
                conversationHistory: () => [],
            }
        );

        const consume = async () => {
            for await (const event of loop.stream(request, new AbortController().signal))
                void event;
        };

        await assert.rejects(consume(), { code: "invalid_output" });
    }
);


test(
    "the Assistant model can create an explicitly requested Author Skill without an Editorial artifact",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-author-skill-loop-"));
        const source = new FileAssistantSkillSource("author", join(root, "skills"));
        const authorSkills = new AuthorSkillService(
            source,
            new SkillRevisionStore(
                root,
                () => new Date("2026-09-21T00:00:00.000Z"),
                () => "11111111-1111-4111-8111-111111111111"
            )
        );
        let modelRequest: AssistantAgentRequest | undefined;
        const engine = {
            async *stream() {
                return;
            },
            async *streamConversation() {
                return;
            },
            async *streamAssistant(request: AssistantAgentRequest) {
                modelRequest = request;
                assert.equal(request.tools.some((tool) => tool.capability === "read_selection"), false);
                const creator = request.tools.find((tool) => tool.capability === "create_author_skill");
                assert.ok(creator);
                assert.equal(creator.description, "create_author_skill");
                assert.ok(request.initialActiveCapabilities?.includes("create_author_skill"));
                assert.ok(request.initialActiveCapabilities?.includes("update_author_skill"));
                const askConciseClarifyingPattern = /Ask a concise clarifying question/;
                assert.match(JSON.stringify(request.skills.find((skill) => skill.id === "skill_creator")?.instructions), askConciseClarifyingPattern);
                await creator.execute(
                    {
                        skillId: "no-em-dashes",
                        skillMarkdown: "---\nid: no-em-dashes\nname: No em dashes\ndescription: Rephrase writing without em dashes.\n" +
                            "version: 1\n---\n# Rewrite\n\nRewrite without em dashes.\n",

                    },
                    new AbortController().signal
                );
                yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "created-skill", text: "Created the Skill." } as const;
            },
        };
        const request: PreparedAssistantRequest = {
            kind: "new",
            requestId: "request",
            articleId: "article",
            authorMessage: "Create a Skill without em dashes.",
            scope: { kind: "selection", baseRevisionId: "revision", startOffset: 0, endOffset: 7 },
            article: { content: "Private Article body", title: "Title" },
            resolvedSkillId: BUILT_IN_SKILL.SKILL_CREATOR,
            execution: { agent: engine, usesCapabilityLoop: true, capabilityActivities: [], pendingActions: [], authorizedActions: [] },
        };
        const loop = new AssistantCapabilityLoop(
            {
                assistant: { setExecution: () => undefined, resolveRequest: () => undefined },
                engines: {
                    resolveAssistantActionIntentVerifier: () => ({
                        verify: async (_message, action) => action === "create_author_skill",
                        verifyCapability: async () => true,
                    }),
                },
                authorSkills,
                capabilities: {
                    generateAlternatives: async () => {
                        throw new Error("Unexpected alternatives generation");
                    },
                    getDefinitions: () => [],
                    discover: () => [],
                    read: () => undefined,
                    executeAction: () => ({ items: [], rules: "", status: "empty" }),
                    stream: async function* () {
                        return;
                    },
                },
                skills: new AssistantSkillCatalog([builtInSkillSource]),
                conversationHistory: () => [],
            }
        );
        try {
            for await (const event of loop.stream(request, new AbortController().signal))
                assert.equal(event.type, EDITORIAL_ENGINE_EVENT.COMPLETED);

            assert.equal(modelRequest?.article, "");
            assert.equal(source.get("no-em-dashes"), undefined);
            assert.equal(authorSkills.listRevisions("no-em-dashes").length, 0);
            loop.commitPendingSkill(request);
            const rewriteWithoutDashesPattern = /Rewrite without em dashes/;
            assert.match(source.get("no-em-dashes")?.instructions ?? "", rewriteWithoutDashesPattern);
            assert.equal(authorSkills.listRevisions("no-em-dashes").length, 1);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);
