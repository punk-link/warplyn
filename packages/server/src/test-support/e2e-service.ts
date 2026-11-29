import { AssistantSkillCatalog } from "../application/assistant/skills/assistant-skill-catalog.js";
import { builtInSkillSource } from "../infrastructure/skills/built-in-skill-source.js";
import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { BUILT_IN_SKILL, EDITORIAL_OPERATION, FACT_CHECK_STATUS } from "@skladno/shared";

import { createApplicationServices } from "../application/create-application-services.js";
import { EditorialService } from "../application/editorial/editorial-service.js";
import { EditorialEngineError } from "../application/editorial/engine/editorial-engine-error.js";
import type { EditorialConversationRequest } from "../application/editorial/engine/editorial-conversation-request.js";
import type { EditorialAssistantRequest } from "../application/editorial/engine/editorial-assistant-request.js";
import type { EditorialEngine } from "../application/editorial/engine/editorial-engine.js";
import type { EditorialEngineEvent } from "../application/editorial/engine/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../application/editorial/engine/editorial-engine-request.js";
import type { EditorialEngineResolver } from "../application/editorial/engine/editorial-engine-resolver.js";
import type { AssistantActionIntentVerifier } from "../application/editorial/assistant-action-intent-verifier.js";
import { EDITORIAL_ENGINE_EVENT } from "../application/editorial/engine/editorial-engine-events.js";
import { loadServerConfig } from "../infrastructure/configuration/config.js";
import { ArticlesRepository, AssistantRepository, EditorialArtifactsRepository, EditorialSessionsRepository, FactChecksRepository, SettingsRepository, StyleCorpusRepository, openDatabase } from "../infrastructure/persistence/index.js";
import { listenForLocalService } from "../infrastructure/lifecycle/service-lifecycle.js";
import { createLocalService } from "../presentation/server.js";


class E2eFixtureEngine implements EditorialEngine {
    async *streamAssistant(request: EditorialAssistantRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        if (request.message === "E2E alternative openings") {
            const tool = request.tools.find((candidate) => candidate.capability === "generate_alternatives");
            assert.ok(tool);
            await tool.execute({ type: "opening" }, signal);
            yield { type: "completed", responseId: "alternatives", text: "" };
            return;
        }

        if (request.message === "E2E selection question") {
            assert.equal(request.article, "");
            const read = request.tools.find((tool) => tool.capability === "read_selection");
            assert.ok(read);
            const result = await read.execute({}, signal);
            assert.ok(JSON.stringify(result).includes("shared repair log"));

            yield { type: "completed", responseId: "selection-question", text: "The ledger is the shared repair log." };

            return;
        }

        if (request.message === "provider error")
            throw new EditorialEngineError("provider", "Deterministic provider failure.");

        if (request.message === "wait") {
            yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Partial fixture response" };
            if (signal.aborted)
                return;

            await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
            return;
        }

        const capabilities = request.initialActiveCapabilities;
        let capability: "fact_check" | "translate" | "generate_proposal" | undefined;
        if (capabilities?.includes("fact_check"))
            capability = "fact_check";
        else if (capabilities?.includes("translate"))
            capability = "translate";
        else if (capabilities?.includes("generate_proposal") || request.message.startsWith("E2E edit") || request.message === "Change ё to е")
            capability = "generate_proposal";

        await this.executeCapability(request, capability, signal);

        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "e2e-assistant", text: "Fixture Assistant completed." };
    }


    private async executeCapability(request: EditorialAssistantRequest, capability: "fact_check" | "translate" | "generate_proposal" | undefined, signal: AbortSignal): Promise<void> {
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
        if (request.authorContext.startsWith("E2E edit with editor notes")) {
            assert.equal(request.article, "The record was useful.");
            assert.ok(request.authorContext.includes("Use ledger as the noun."));
            assert.ok(!request.authorContext.includes("Keep this private note separate."));
            yield { type: "completed", responseId: "editor-notes-replacement", text: "The ledger helped." };

            return;
        }

        if (request.authorContext === "E2E edit bounded selection") {
            assert.equal(request.article, "The record was useful.");
            assert.equal(request.selectionContext?.preceding.trim(), "The ledger is the shared repair log.");
            assert.equal(request.selectionContext?.following.trim(), "We kept it dry.");

            yield { type: "completed", responseId: "selection-replacement", text: "The ledger helped." };

            return;
        }

        if (request.authorContext === "provider error")
            throw new EditorialEngineError("provider", "Deterministic provider failure.");

        if (request.authorContext === "wait") {
            yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Partial fixture response" };
            await new Promise<void>((resolve) => signal.addEventListener("abort", () => resolve(), { once: true }));
            return;
        }

        if (request.authorContext.startsWith("E2E edit")) {
            yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "e2e-edit", text: request.article === "Original fixture Article." ? "Improved fixture Article." : "Original fixture Article. Improved." };
            return;
        }

        if (request.skillId === BUILT_IN_SKILL.CONCISE_REWRITE) {
            yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "e2e-concise", text: "Retries need limits." };
            return;
        }

        if (request.operation === EDITORIAL_OPERATION.FACT_CHECK) {
            yield* this.streamFactCheck(request, signal);
            return;
        }

        if (request.operation === EDITORIAL_OPERATION.TRANSLATION) {
            const protectedFixture = request.article.startsWith("Protected translation fixture.");
            yield {
                type: EDITORIAL_ENGINE_EVENT.COMPLETED,
                responseId: "e2e-translation",
                text: protectedFixture ? request.article.replace("Protected translation fixture.", "Traducción protegida.") : "Texto de traducción de prueba.",
                translation: {
                    targetLanguage: request.targetLanguage ?? "Spanish",
                    protectedSpans: protectedFixture ? ["API-v2", "42", "42", "https://example.com/" + "long-path/".repeat(30), '"Quoted value"', "const result = call();\n\nreturn result;"] : [],
                    title: "Fixture Article — Spanish"
                }
            };

            return;
        }

        yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "Original fixture Article.\n\nImproved " };
        yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "e2e-proposal", text: "Original fixture Article.\n\nImproved fixture note." };
    }


    private async *streamFactCheck(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        yield {
            type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS,
            tool: "claim_extraction", status: "started"
        };
        if (request.authorContext === "inspect pending claims" || request.authorContext === "restore pending claims") {
            yield* streamSelectableFixtureClaims(request, signal);
            return;
        }

        yield {
            type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS,
            tool: "claim_extraction",
            status: "completed",
            claims: [{
                claim: "The fixture claim is supported.",
                checked: false
            }]
        };
        yield {
            type: EDITORIAL_ENGINE_EVENT.COMPLETED,
            responseId: "e2e-fact-check",
            text: "",
            factCheck: {
                reviewedRevisionId: "",
                createdAt: "2026-01-01T00:00:00.000Z",
                findings: [{
                    claim: "The fixture claim is supported.",
                    status: FACT_CHECK_STATUS.SUPPORTED,
                    rationale: "Deterministic fixture evidence.",
                    uncertainty: "low",
                    sources: [{
                        url: "https://example.test/source",
                        title: "Fixture source",
                        excerpt: "Fixture evidence",
                        quality: "primary"
                    }]
                }],
            },
        };

        return;
    }


    async *streamConversation(request: EditorialConversationRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
        yield* this.stream({ operation: EDITORIAL_OPERATION.FLOW_REVISION, article: request.article, authorContext: request.message }, signal);
    }
}


async function* streamSelectableFixtureClaims(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
    const first = "The first fixture claim.";
    const second = "The second fixture claim.";
    yield {
        type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS, tool: "claim_extraction", status: "completed", claims: [
            { claim: first, checked: false }, { claim: second, checked: false },
        ]
    };

    yield {
        type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS, tool: "claim_extraction", status: "completed", claims: [
            { claim: first, checked: false, checking: true }, { claim: second, checked: false, checking: true },
        ]
    };

    await waitForFixtureSelection(request, signal, first);
    if (signal.aborted)
        return;

    const claims = request.authorContext === "restore pending claims" ? [first, second] : [second];
    yield {
        type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "e2e-fact-check", text: "", factCheck: {
            findings: claims.map((claim) => ({
                claim, status: FACT_CHECK_STATUS.SUPPORTED, rationale: "Fixture evidence.", uncertainty: "low", sources: [],
            }))
        }
    };
}


function waitForFixtureSelection(request: EditorialEngineRequest, signal: AbortSignal, claim: string): Promise<void> {
    return new Promise((resolve) => {
        let skipped = false;
        const interval = setInterval(() => {
            skipped ||= Boolean(request.skipFactCheckClaim?.(claim));
            if (signal.aborted || (skipped && (request.authorContext === "inspect pending claims" || !request.skipFactCheckClaim?.(claim)))) {
                clearInterval(interval);
                clearTimeout(timeout);
                resolve();
            }
        }, 20);
        const timeout = setTimeout(() => {
            clearInterval(interval);
            resolve();
        }, 60_000);
    });
}


const isolatedE2eDataDirectory = mkdtempSync(join(tmpdir(), "warplyn-e2e-service-"));
const config = loadServerConfig({ ...process.env, WARPLYN_DATA_DIR: isolatedE2eDataDirectory });
const database = openDatabase(config.databasePath);
const articles = new ArticlesRepository(database);
const artifacts = new EditorialArtifactsRepository(database);
const factChecks = new FactChecksRepository(database);
const settings = new SettingsRepository(database);
const sessions = new EditorialSessionsRepository(database, (articleId) => Boolean(articles.getArticle(articleId)));
const styleCorpus = new StyleCorpusRepository(database);
const assistant = new AssistantRepository(database);
const editVerifier: AssistantActionIntentVerifier = {
    verify: async (message) => message === "E2E edit and apply" || message === "Change ё to е",
    verifyReplacement: async (message) => message.startsWith("E2E edit"),
};
const fixtureEngine = new E2eFixtureEngine();
const engines: EditorialEngineResolver = {
    resolve: () => fixtureEngine, resolveAssistant: () => fixtureEngine, resolveAssistantActionIntentVerifier: () => editVerifier,
    resolveArticleTitleGenerator: () => ({
        alternatives: async () => ["A grounded alternative", "Another opening", "An invitation to discuss"],
        generate: async (content) => {
            if (content.includes("Delayed title generation"))
                await new Promise((resolve) => setTimeout(resolve, 5000));

            if (content.includes("Title generation unavailable"))
                throw new Error("Fixture title generation failed");

            return "Community gardens";
        }
    }),
};

assistant.seedGreetings();
const editorial = new EditorialService(
    { articles, sessions, styleCorpus, artifacts, factChecks },
    { engines, sessionContinuationEnabled: false },
);
const services = createApplicationServices({
    skills: { catalog: new AssistantSkillCatalog([builtInSkillSource]) },
    stores: { articles, styleCorpus, assistant, artifacts, engines, factChecks },
    settings: {
        settings,
        dateTimeFormat: { read: async () => ({ locale: "en" }) },
        models: { list: async () => [] },
        createConnectionId: randomUUID,
    },
    integration: { editorial },
});
const service = createLocalService(config, editorial, services);

void listenForLocalService(service, config.port, config.host);


function shutdown(): void {
    service.close(() => {
        database.close();
        rmSync(isolatedE2eDataDirectory, { recursive: true, force: true });
    });
}


process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
