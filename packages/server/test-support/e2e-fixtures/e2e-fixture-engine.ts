import assert from "node:assert/strict";
import { EDITORIAL_OPERATION, FACT_CHECK_STATUS } from "@skladno/shared";
import { ModelExecutionError } from "../../src/application/model-execution/errors/model-execution-error.js";
import type { AssistantConversationRequest } from "../../src/application/assistant/agent/requests/assistant-conversation-request.js";
import type { AssistantAgentRequest } from "../../src/application/assistant/agent/requests/assistant-agent-request.js";
import type { EditorialEngine } from "../../src/application/editorial/engine/ports/editorial-engine.js";
import type { EditorialEngineEvent } from "../../src/application/editorial/engine/events/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../../src/application/editorial/engine/requests/editorial-engine-request.js";
import { EDITORIAL_ENGINE_EVENT } from "../../src/application/editorial/engine/events/editorial-engine-events.js";
import { createTranslationFixture } from "../e2e-translation-fixture.js";
import {
    completedFixture,
    getAssistantFixtureCapability,
    getEditorialFixtureKind,
    streamSelectableFixtureClaims,
    type EditorialFixtureKind,
} from "../e2e-fixture-support.js";


export class E2eFixtureEngine implements EditorialEngine {
    async *streamAssistant(request: AssistantAgentRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        if (request.message === "E2E alternative openings") {
            await this.generateAlternativeOpenings(request, signal);
            yield { type: "completed", responseId: "alternatives", text: "" };

            return;
        }

        if (request.message === "E2E selection question") {
            await this.verifySelectionRead(request, signal);

            yield { type: "completed", responseId: "selection-question", text: "The ledger is the shared repair log." };

            return;
        }

        if (request.message === "provider error")
            throw new ModelExecutionError("provider", "Deterministic provider failure.");

        if (request.message === "wait") {
            yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Partial fixture response" };
            if (signal.aborted)
                return;

            await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));

            return;
        }

        await this.executeCapability(request, getAssistantFixtureCapability(request), signal);

        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "e2e-assistant", text: "Fixture Assistant completed." };
    }


    private async generateAlternativeOpenings(request: AssistantAgentRequest, signal: AbortSignal): Promise<void> {
        const tool = request.tools.find((candidate) => candidate.capability === "generate_alternatives");
        assert.ok(tool);
        await tool.execute({ type: "opening" }, signal);
    }


    private async verifySelectionRead(request: AssistantAgentRequest, signal: AbortSignal): Promise<void> {
        assert.equal(request.article, "");
        const read = request.tools.find((tool) => tool.capability === "read_selection");
        assert.ok(read);
        const result = await read.execute({}, signal);
        assert.ok(JSON.stringify(result).includes("shared repair log"));
    }


    private async executeCapability(
        request: AssistantAgentRequest,
        capability: "fact_check" | "translate" | "generate_proposal" | undefined,
        signal: AbortSignal
    ): Promise<void> {
        if (!capability)
            return;

        const tool = request.tools.find((candidate) => candidate.capability === capability);
        if (!tool)
            throw new Error(`E2E fixture expected ${capability} capability`);

        const input: Record<string, string> = {};
        if (capability === "generate_proposal")
            input.operation = EDITORIAL_OPERATION.FLOW_REVISION;
        else if (capability === "translate")
            input.targetLanguage = "Spanish";

        await tool.execute(input, signal);
    }


    async *stream(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        yield* this.streamFixture(request, signal, getEditorialFixtureKind(request));
    }


    private async *streamFixture(
        request: EditorialEngineRequest,
        signal: AbortSignal,
        kind: EditorialFixtureKind,
    ): AsyncIterable<EditorialEngineEvent> {
        switch (kind) {
            case "editor-notes":
                yield this.editorNotesReplacement(request);
                return;
            case "selection":
                yield this.selectionReplacement(request);
                return;
            case "provider-error":
                throw new ModelExecutionError("provider", "Deterministic provider failure.");
            case "wait":
                yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Partial fixture response" };
                await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
                return;
            case "edit":
                yield completedFixture(
                    "e2e-edit",
                    request.article === "Original fixture Article."
                        ? "Improved fixture Article." : "Original fixture Article. Improved."
                );
                return;
            case "concise":
                yield completedFixture("e2e-concise", "Retries need limits.");
                return;
            case "fact-check":
                yield* this.streamFactCheck(request, signal);
                return;
            case "translation":
                yield createTranslationFixture(request);
                return;
            case "proposal":
                yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Original fixture Article.\n\nImproved " };
                yield completedFixture("e2e-proposal", "Original fixture Article.\n\nImproved fixture note.");
        }
    }


    private editorNotesReplacement(request: EditorialEngineRequest): EditorialEngineEvent {
        assert.equal(request.article, "The record was useful.");
        assert.ok(request.authorContext.includes("Use ledger as the noun."));
        assert.ok(!request.authorContext.includes("Keep this private note separate."));

        return completedFixture("editor-notes-replacement", "The ledger helped.");
    }


    private selectionReplacement(request: EditorialEngineRequest): EditorialEngineEvent {
        assert.equal(request.article, "The record was useful.");
        assert.equal(request.selectionContext?.preceding.trim(), "The ledger is the shared repair log.");
        assert.equal(request.selectionContext?.following.trim(), "We kept it dry.");

        return completedFixture("selection-replacement", "The ledger helped.");
    }


    private async *streamFactCheck(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        yield {
            type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS,
            tool: "claim_extraction",
            status: "started"
        };
        if (request.authorContext === "inspect pending claims" || request.authorContext === "restore pending claims") {
            yield* streamSelectableFixtureClaims(request, signal);
            return;
        }

        yield {
            type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS,
            tool: "claim_extraction",
            status: "completed",
            claims: [
                {
                    claim: "The fixture claim is supported.",
                    checked: false
                }
            ]
        };
        yield this.completedFactCheck();
    }


    private completedFactCheck(): EditorialEngineEvent {
        return {
            type: EDITORIAL_ENGINE_EVENT.COMPLETED,
            responseId: "e2e-fact-check",
            text: "",
            factCheck: {
                reviewedRevisionId: "",
                createdAt: "2026-01-01T00:00:00.000Z",
                findings: [
                    {
                        claim: "The fixture claim is supported.",
                        status: FACT_CHECK_STATUS.SUPPORTED,
                        rationale: "Deterministic fixture evidence.",
                        uncertainty: "low",
                        sources: [
                            {
                                url: "https://example.test/source",
                                title: "Fixture source",
                                excerpt: "Fixture evidence",
                                quality: "primary"
                            }
                        ]
                    }
                ],
            },
        };

    }


    async *streamConversation(request: AssistantConversationRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        yield* this.stream({ operation: EDITORIAL_OPERATION.FLOW_REVISION, article: request.article, authorContext: request.message }, signal);
    }
}

