import type { ApplicationModelResolver } from "../../../src/application/application-model-resolver.js";
import { AssistantSkillCatalog } from "../../../src/application/skills/catalog/assistant-skill-catalog.js";
import { builtInSkillSource } from "../../../src/infrastructure/skills/built-in/built-in-skill-source.js";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import {
    APPLICATION_ERROR, HTTP_STATUS, ELECTRON_APPLICATION_METHOD, ELECTRON_IPC_CHANNEL, defaultGeneralSettings,
    type ElectronStreamRequest, type ElectronStreamEvent, type ElectronApplicationMethod,
    type ElectronApplicationArguments, type ElectronIpcError, type ElectronInvokeResult, type InterfaceLocale,
} from "@skladno/shared";

import { createApplicationServices } from "../../../src/application/create-application-services.js";
import { EditorialService } from "../../../src/application/editorial/services/editorial-service.js";
import { EDITORIAL_ENGINE_EVENT } from "../../../src/application/editorial/engine/events/editorial-engine-events.js";
import type { EditorialEngine as GenerationEngine } from "../../../src/application/editorial/engine/ports/editorial-engine.js";
import type { AssistantAgent } from "../../../src/application/assistant/agent/ports/assistant-agent.js";

type EditorialEngine = GenerationEngine & AssistantAgent;
import { ApplicationServiceError } from "../../../src/application/errors/application-service-error.js";
import { openDatabase } from "../../../src/infrastructure/persistence/index.js";
import { createTestPersistence } from "../../../test-support/create-test-persistence.js";
import { registerElectronIpcApplicationAdapter } from "../../../src/infrastructure/electron/electron-ipc-application-adapter.js";
import type { ElectronIpcMain, ElectronIpcMainEvent } from "../../../src/infrastructure/electron/electron-ipc-types.js";


class FakeIpcMain implements ElectronIpcMain {
    private readonly handlers = new Map<string, (event: ElectronIpcMainEvent, request: unknown) => Promise<ElectronInvokeResult> | ElectronInvokeResult>();


    private readonly listeners = new Map<string, (event: ElectronIpcMainEvent, payload: unknown) => void>();


    handle(channel: string, listener: (event: ElectronIpcMainEvent, request: unknown) => Promise<ElectronInvokeResult> | ElectronInvokeResult): void {
        this.handlers.set(channel, listener);
    }


    on(channel: string, listener: (event: ElectronIpcMainEvent, payload: unknown) => void): void {
        this.listeners.set(channel, listener);
    }


    invoke<Method extends ElectronApplicationMethod>(
        request: { method: Method; args: ElectronApplicationArguments<Method> }
    ): Promise<ElectronInvokeResult<Method>> | ElectronInvokeResult<Method> {
        return this.invokeRaw(request) as Promise<ElectronInvokeResult<Method>> | ElectronInvokeResult<Method>;
    }


    invokeRaw(request: unknown): Promise<ElectronInvokeResult> | ElectronInvokeResult {
        return this.handlers.get(ELECTRON_IPC_CHANNEL.invoke)!({ sender: { send: () => undefined } }, request);
    }


    stream(request: ElectronStreamRequest): Promise<ElectronStreamEvent> {
        return new Promise(
            (resolve) => {
                this.listeners.get(ELECTRON_IPC_CHANNEL.stream)!(
                    {
                        sender: {
                            send: (_channel, event) => {
                                if (event.event.type === "error" || event.event.type === "completed")
                                    resolve(event);
                            }
                        }
                    },
                    request
                );
            }
        );
    }
}


function createAdapter(
    engine?: EditorialEngine,
    onInterfaceLocaleChanged?: (locale: InterfaceLocale) => void,
): { ipcMain: FakeIpcMain; persistence: ReturnType<typeof createTestPersistence>; close: () => void } {
    const directory = mkdtempSync(join(tmpdir(), "skladno-electron-ipc-"));
    const database = openDatabase(join(directory, "skladno.sqlite"));
    const persistence = createTestPersistence(database);
    const engines = { resolve: () => engine, resolveAssistant: () => engine };
    const services = createAdapterServices(persistence, engines);
    const editorial = new EditorialService(
        {
            articles: persistence.articles,
            sessions: persistence.editorialSessions,
            styleCorpus: persistence.styleCorpus,
            artifacts: persistence.editorialArtifacts,
            factChecks: persistence.factChecks
        },

        { engines, sessionContinuationEnabled: false },
    );
    const ipcMain = new FakeIpcMain();

    registerElectronIpcApplicationAdapter(ipcMain, services, editorial, () => "2026-08-10T00:00:00.000Z", onInterfaceLocaleChanged);

    return {
        ipcMain,
        persistence,
        close: () => {
            database.close();
            rmSync(directory, { recursive: true, force: true });
        },
    };
}


test(
    "native locale follows successfully persisted General Settings only",
    async () => {
        const locales: InterfaceLocale[] = [];
        const adapter = createAdapter(undefined, (locale) => locales.push(locale));
        try {
            const updated = await adapter.ipcMain.invoke(
                {
                    method: "updateGeneralSettings",
                    args: [{ ...defaultGeneralSettings, interfaceLocale: "es" }],
                }
            );
            assert.equal(updated.ok, true);
            assert.deepEqual(locales, ["es"]);
            const invalid = await adapter.ipcMain.invoke({ method: "updateGeneralSettings", args: [JSON.parse('{"theme":"invalid"}')] });
            assert.equal(invalid.ok, false);
            assert.deepEqual(locales, ["es"]);
        } finally {
            adapter.close();
        }
    }
);


function createAdapterServices(persistence: ReturnType<typeof createTestPersistence>, engines: ApplicationModelResolver) {
    return createApplicationServices(
        {
            skills: { catalog: new AssistantSkillCatalog([builtInSkillSource]) },
            stores: {
                articles: persistence.articles,
                styleCorpus: persistence.styleCorpus,
                assistant: persistence.assistant,
                artifacts: persistence.editorialArtifacts,
                engines,
                factChecks: persistence.factChecks
            },

            settings: {
                settings: persistence.settings,
                dateTimeFormat: { read: async () => ({ locale: "en" }) },
                models: { list: async () => [] },
                createConnectionId: () => "connection"
            },

        }
    );
}


// Product scenario: editorial-workflows.standalone-editorial-request-timeout
test(
    "Electron standalone Editorial deadline bounds slow output and ignores a late completion",
    { timeout: 10_000 },
    async (context) => {
        let releaseLateCompletion: () => void = () => undefined;
        let started: () => void = () => undefined;
        let providerSignal: AbortSignal | undefined;
        const lateCompletion = new Promise<void>(
            (resolve) => {
                releaseLateCompletion = resolve;
            }
        );
        const entered = new Promise<void>(
            (resolve) => {
                started = resolve;
            }
        );
        const adapter = createAdapter(
            {
                async *stream(_request, signal) {
                    providerSignal = signal;
                    started();
                    yield { type: EDITORIAL_ENGINE_EVENT.TEXT_DELTA, delta: "A slow update." };
                    await lateCompletion;
                    yield { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "late", text: "A completed Proposal." };
                },
                async *streamConversation() {
                    yield* [];
                },
                async *streamAssistant() {
                    yield* [];
                },
            }
        );
        try {
            adapter.persistence.settings.saveSetting("application-general", { assistantRequestTimeoutMinutes: 1 });
            const article = adapter.persistence.articles.createArticle({ title: "Draft", content: "Original Article text." });
            context.mock.timers.enable({ apis: ["setTimeout"] });
            const stream = adapter.ipcMain.stream(
                {
                    kind: "editorial",
                    streamId: "standalone-editorial-deadline",
                    articleId: article.id,
                    input: { requestId: "standalone-editorial-deadline", operation: "flow_revision", authorContext: "Tighten the prose." }
                }
            );
            await entered;
            const independent = adapter.persistence.articles.createArticle({ title: "Independent save", content: "Still responsive." });
            assert.equal(independent.currentRevision.content, "Still responsive.");
            context.mock.timers.tick(60_000);
            await new Promise<void>((resolve) => setImmediate(resolve));
            assert.equal(providerSignal?.aborted, true, "The configured deadline must abort the active Editorial stream");

            const result = await stream;
            assert.equal(result.event.type, "error");
            if (result.event.type === "error")
                assert.equal(result.event.errorCode, APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT);

            releaseLateCompletion();
            await new Promise<void>((resolve) => setImmediate(resolve));

            assert.deepEqual(adapter.persistence.editorialArtifacts.listEditorialArtifacts(article.id), []);
            assert.equal(adapter.persistence.articles.getArticle(article.id)?.currentRevision.content, "Original Article text.");
        } finally {
            context.mock.timers.reset();
            adapter.close();
        }
    }
);


test(
    "Electron acceptance enforces edited protected content and Revision conflicts",
    async () => {
        const adapter = createAdapter();
        try {
            const { articles, editorialArtifacts } = adapter.persistence;
            const article = articles.createArticle({ title: "Edited", content: "Original 42" });
            const artifact = editorialArtifacts.createEditorialArtifact(
                {
                    articleId: article.id,
                    revisionId: article.currentRevisionId,
                    kind: "assistant-proposal",
                    content: JSON.stringify({ proposal: "Generated 42" })
                }
            );
            const provenance = { kind: "accepted-proposal", editorialArtifactId: artifact.id, wholeProposal: true };
            const apply = (content: string) => adapter.ipcMain.invoke(
                {
                    method: "acceptProposal",
                    args: [
                        article.id,
                        {
                            baseRevisionId: article.currentRevisionId,
                            content,
                            provenance,
                        }
                    ]
                }
            );
            assert.deepEqual(await apply("Author 43"), { ok: false, error: { code: APPLICATION_ERROR.PROPOSAL_EDIT_INVALID, status: HTTP_STATUS.BAD_REQUEST } });
            assert.equal(articles.listRevisions(article.id).length, 1);
            assert.equal((await apply("Author 42")).ok, true);
            const stale = await apply("Author 42");
            assert.ok(!stale.ok);
            assert.equal(stale.error.code, APPLICATION_ERROR.REVISION_CONFLICT);
            assert.equal(articles.listRevisions(article.id).length, 2);
        } finally {
            adapter.close();
        }
    }
);


test(
    "Electron refresh acceptance uses the existing finite operation and preserves translation history",
    async () => {
        const adapter = createAdapter();
        try {
            const { articles, editorialArtifacts } = adapter.persistence;
            const source = articles.createArticle({ title: "Source", content: "Original", language: "en" });
            const target = articles.createArticle(
                {
                    title: "Spanish",
                    content: "Original español",
                    language: "es",
                    sourceArticleId: source.id,
                    sourceRevisionId: source.currentRevisionId
                }
            );
            const revision = articles.saveRevision(source.id, { baseRevisionId: source.currentRevisionId, content: "Updated" });
            const artifact = editorialArtifacts.createEditorialArtifact(
                {
                    articleId: source.id,
                    revisionId: revision.id,
                    kind: "assistant-proposal",
                    content: JSON.stringify(
                        {
                            proposal: "Actualizado",
                            translation: {
                                targetLanguage: "Spanish",
                                protectedSpans: []
                            }
                        }
                    )
                }
            );
            const accepted = await adapter.ipcMain.invoke(
                {
                    method: "acceptProposal",
                    args: [
                        target.id,
                        {
                            baseRevisionId: target.currentRevisionId,
                            content: "Actualizado",
                            provenance: {},
                            translationRefresh: { editorialArtifactId: artifact.id }
                        }
                    ]
                }
            );
            assert.equal(accepted.ok, true);
            assert.equal(articles.getArticle(target.id)?.sourceRevisionId, revision.id);
            assert.equal(articles.listRevisions(target.id).length, 2);
            assert.equal(articles.getRevision(target.id, target.currentRevisionId)?.content, "Original español");
        } finally {
            adapter.close();
        }
    }
);


test(
    "Electron IPC checks typography without a provider and validates saves",
    async () => {
        const adapter = createAdapter();
        try {
            const article = adapter.persistence.articles.createArticle({ title: "Typography", content: "Wait...", language: "en" });
            const saved = await adapter.ipcMain.invoke(
                {
                    method: "setTypographyConfiguration",
                    args: [
                        {
                            language: "en",
                            articleId: undefined,
                            preferences: {
                                rules: [{ id: "dots", definition: { kind: "ellipsis", form: "…" } }],
                                disabled: [],
                            }
                        }
                    ]
                }
            );
            assert.equal(saved.ok, true);
            const result = await adapter.ipcMain.stream(
                {
                    kind: "editorial",
                    streamId: "typography",
                    articleId: article.id,
                    input: { requestId: "typography", operation: "style_review", reviewMode: "typography" },
                }
            );
            assert.equal(result.event.type, "completed");
            if (result.event.type === "completed" && "styleReview" in result.event) {
                assert.equal(result.event.text, "Wait…");
                assert.equal(result.event.styleReview?.typography?.local, true);
            }

            const recovered = await adapter.ipcMain.invoke({ method: "getTypographyReview", args: [article.id] });
            assert.equal(recovered.ok && recovered.value?.proposal, "Wait…");
            const invalid = await adapter.ipcMain.invoke(
                {
                    method: "setTypographyRules",
                    args: [[{ id: "invalid", definition: { kind: "contextual", instruction: " " } }]],
                }
            );
            assert.equal(invalid.ok, false);
            assert.equal(adapter.persistence.styleCorpus.getStyleCorpus().profile?.version, 1);
        } finally {
            adapter.close();
        }
    }
);


test(
    "Electron IPC invokes application services and serializes conflict details",
    async () => {
        const adapter = createAdapter();
        try {
            const health = await adapter.ipcMain.invoke({ method: "getHealth", args: [] });
            assert.deepEqual(health, { ok: true, value: { status: "ok", service: "skladno-local-service", timestamp: "2026-08-10T00:00:00.000Z" } });

            const rejectedTranslation = await adapter.ipcMain.invoke({ method: ELECTRON_APPLICATION_METHOD.rejectTranslation, args: ["article", "artifact"] });
            assert.deepEqual(rejectedTranslation, { ok: true, value: undefined });

            const invalidClaim = await adapter.ipcMain.invoke(
                {
                    method: ELECTRON_APPLICATION_METHOD.setAssistantClaimSelected,
                    args: ["article", "request", " ", false]
                }
            );
            assert.deepEqual(invalidClaim, { ok: false, error: { code: APPLICATION_ERROR.INVALID_REQUEST, status: HTTP_STATUS.BAD_REQUEST } });

            const created = await adapter.ipcMain.invoke({ method: "createArticle", args: [{ title: "Draft", content: "first" }] });
            assert.equal(created.ok, true);
            if (!created.ok)
                return;

            const article = created.value;
            const draft = await adapter.ipcMain.invoke(
                {
                    method: "saveArticleDraft",
                    args: [
                        article.id,
                        {
                            content: "checkpoint",
                            baseRevisionId: article.currentRevisionId
                        }
                    ]
                }
            );
            assert.equal(draft.ok, true);
            if (!draft.ok)
                return;

            const conflict = await adapter.ipcMain.invoke(
                {
                    method: "saveArticleDraft",
                    args: [
                        article.id,
                        {
                            content: "stale",
                            baseRevisionId: article.currentRevisionId,
                            expectedDraftVersion: 0
                        }
                    ]
                }
            );
            assert.equal(conflict.ok, false);
            if (conflict.ok)
                return;

            const error = conflict.error as ElectronIpcError;
            assert.equal(error.code, "draft_conflict");
            assert.equal(error.status, 409);
            assert.equal(error.article?.id, article.id);
            assert.equal(error.draft?.version, 1);
        } finally {
            adapter.close();
        }
    }
);


test(
    "Electron IPC starts retries and enforces their two-minute deadline",
    async (context) => {
        let calls = 0;
        const adapter = createAdapter(
            {
                async *stream() {
                    yield* [];
                },
                async *streamConversation() {
                    yield* [];
                    calls += 1;
                    if (calls > 1)
                        await new Promise<void>(() => undefined);

                    throw new ApplicationServiceError(APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT, HTTP_STATUS.BAD_REQUEST);
                },
            }
        );
        try {
            const created = await adapter.ipcMain.invoke({ method: "createArticle", args: [{ title: "Timeout", content: "Hello" }] });
            assert.ok(created.ok);
            const event = await adapter.ipcMain.stream(
                {
                    kind: "assistant",
                    streamId: "timeout-stream",
                    articleId: created.value.id,
                    input: {
                        kind: "new",
                        requestId: "timeout-request",
                        authorMessage: "Hello",
                        scope: {
                            kind: "article",
                            baseRevisionId: created.value.currentRevisionId
                        }
                    }
                }
            );
            assert.equal(event.event.type, "error");
            if (event.event.type === "error")
                assert.equal(event.event.errorCode, APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT);

            context.mock.timers.enable({ apis: ["setTimeout"] });
            let finished = false;
            const retry = adapter.ipcMain.stream(
                {
                    kind: "assistant",
                    streamId: "retry-stream",
                    articleId: created.value.id,
                    input: {
                        kind: "retry",
                        requestId: "retry-request",
                        retryOfRequestId: "timeout-request"
                    }
                }
            ).then(
                (result) => {
                    finished = true;
                    return result;
                }
            );
            await new Promise<void>((resolve) => setImmediate(resolve));
            assert.equal(calls, 2, "Retry must reach the service instead of leaving the renderer waiting indefinitely");
            context.mock.timers.tick(119_999);
            assert.equal(finished, false);
            context.mock.timers.tick(1);
            const retried = await retry;
            assert.equal(retried.event.type, "error");
            if (retried.event.type === "error")
                assert.equal(retried.event.errorCode, APPLICATION_ERROR.ASSISTANT_REQUEST_TIMED_OUT);

            const invalid = await adapter.ipcMain.stream(
                {
                    kind: "assistant",
                    streamId: "invalid-retry-stream",
                    articleId: created.value.id,
                    input: {
                        kind: "retry",
                        requestId: "invalid-retry-request",
                        retryOfRequestId: "missing-request"
                    }
                }
            );
            assert.equal(invalid.event.type, "error");
            if (invalid.event.type === "error")
                assert.equal(invalid.event.errorCode, APPLICATION_ERROR.ASSISTANT_RETRY_INVALID);

            assert.equal(calls, 2);
        } finally {
            context.mock.timers.reset();
            adapter.close();
        }
    }
);


test(
    "Electron IPC rejects invalid publishing settings before persistence",
    async () => {
        const adapter = createAdapter();
        try {
            const invalid = await adapter.ipcMain.invoke(
                {
                    method: ELECTRON_APPLICATION_METHOD.setPublishingSettings,
                    args: [
                        {
                            defaultProfileId: "custom-00000000-0000-0000-0000-000000000001",
                            customProfiles: []
                        } as never
                    ]
                }
            );
            assert.equal(invalid.ok, false);
            if (invalid.ok)
                return;

            assert.equal(invalid.error.code, "unsupported_publishing_profile");
            assert.equal(invalid.error.status, 400);

            const settings = await adapter.ipcMain.invoke({ method: ELECTRON_APPLICATION_METHOD.getPublishingSettings, args: [] });
            assert.deepEqual(settings, { ok: true, value: { defaultProfileId: "default", customProfiles: [] } });
        } finally {
            adapter.close();
        }
    }
);

test(
    "Skill recovery uses finite zero-argument IPC methods",
    async () => {
        const adapter = createAdapter();
        try {
            for (const method of ["getAssistantSkillRecovery", "retryAssistantSkillRecovery"] as const) {
                assert.deepEqual(await adapter.ipcMain.invoke({ method, args: [] }), { ok: true, value: { kind: "ready" } });
                assert.deepEqual(
                    await adapter.ipcMain.invokeRaw({ method, args: ["untrusted path"] }),
                    {
                        ok: false,
                        error: { code: APPLICATION_ERROR.INVALID_REQUEST, status: HTTP_STATUS.BAD_REQUEST },
                    }
                );
            }
        } finally {
            adapter.close();
        }
    }
);


test(
    "Electron summary reads load scoped bodies and reject malformed identifiers",
    async () => {
        const adapter = createAdapter();
        try {
            const article = adapter.persistence.articles.createArticle({ title: "Summary", content: "Snapshot" });
            const summaries = await adapter.ipcMain.invoke({ method: "listArticleSummaries", args: [] });
            assert.ok(summaries.ok);
            assert.ok(!("currentRevision" in summaries.value[0]));
            const full = await adapter.ipcMain.invoke({ method: "getArticle", args: [article.id] });
            assert.deepEqual(full, { ok: true, value: article });
            const revisions = await adapter.ipcMain.invoke({ method: "listArticleRevisionSummaries", args: [article.id] });
            assert.ok(revisions.ok);
            assert.equal(revisions.value[0].characterCount, 8);
            assert.ok(!("content" in revisions.value[0]));
            const revision = await adapter.ipcMain.invoke({ method: "getArticleRevision", args: [article.id, article.currentRevisionId] });
            assert.deepEqual(revision, { ok: true, value: article.currentRevision });
            const wrongArticle = await adapter.ipcMain.invoke({ method: "getArticleRevision", args: ["missing", article.currentRevisionId] });
            assert.deepEqual(wrongArticle, { ok: false, error: { code: APPLICATION_ERROR.REVISION_NOT_FOUND, status: HTTP_STATUS.NOT_FOUND } });
            const invalid = await adapter.ipcMain.invoke({ method: "getArticle", args: [" "] });
            assert.deepEqual(invalid, { ok: false, error: { code: APPLICATION_ERROR.INVALID_REQUEST, status: HTTP_STATUS.BAD_REQUEST } });
            const history = await adapter.ipcMain.invoke({ method: "listAssistantMessageHistory", args: [article.id] });
            assert.ok(history.ok);
            assert.equal(history.value.messages[0].kind, "greeting");
            assert.deepEqual(history.value.revisionContents, {});
        } finally {
            adapter.close();
        }
    }
);
