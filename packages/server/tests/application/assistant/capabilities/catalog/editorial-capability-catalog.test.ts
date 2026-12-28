import assert from "node:assert/strict";
import { createActionCapabilityHandlers } from "../../../../../src/application/create-action-capability-handlers.js";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { EditorialService } from "../../../../../src/application/editorial/services/editorial-service.js";
import { PublishingService } from "../../../../../src/application/publishing/services/publishing-service.js";
import { StyleCorpusService } from "../../../../../src/application/editorial/style/services/style-corpus-service.js";
import { openDatabase } from "../../../../../src/infrastructure/persistence/database/database.js";
import { createTestPersistence } from "../../../../../test-support/create-test-persistence.js";
import { EDITORIAL_CAPABILITY, EditorialCapabilityCatalog, editorialCapabilityDefinitions, isValidatedEditorialCapabilityCall,
    validateEditorialCapabilityCoverage } from "../../../../../src/application/assistant/capabilities/catalog/editorial-capability-catalog.js";


function withCatalog(
    run: (
        catalog: EditorialCapabilityCatalog,
        article: import("@skladno/shared").Article,
        stores: Pick<ReturnType<typeof createTestPersistence>, "assistant" | "editorialArtifacts">
    ) => void
): void {
    const directory = mkdtempSync(join(tmpdir(), "skladno-capability-catalog-"));
    const database = openDatabase(join(directory, "skladno.sqlite"));
    try {
        const persistence = createTestPersistence(database);
        const article = persistence.articleService.createArticle({ title: "Catalog", content: "Private Article body" });
        const engines = { resolve: () => undefined };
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
        const publishing = new PublishingService(persistence.settings);
        const styleCorpus = new StyleCorpusService(persistence.styleCorpus, engines, persistence.articles);
        const actions = createActionCapabilityHandlers({ articles: persistence.articleService, publishing, styleCorpus, assistant: persistence.assistant });
        run(
            new EditorialCapabilityCatalog(
                persistence.articleService,
                persistence.editorialArtifacts,
                publishing,
                editorial,
                styleCorpus,
                { listFactChecks: () => [] },
                actions
            ),
            article,
            persistence
        );
    } finally {
        database.close();
        rmSync(directory, { recursive: true, force: true });
    }
}


test(
    "the editorial capability catalog declares only bounded existing application paths",
    () => withCatalog(
        (catalog, article) => {
            assert.deepEqual(catalog.getDefinitions(), editorialCapabilityDefinitions);
            assert.equal(new Set(editorialCapabilityDefinitions.map((capability) => capability.id)).size, editorialCapabilityDefinitions.length);
            assert.ok(
                editorialCapabilityDefinitions.every(
                    (capability) => capability.allowedContext === "article" && capability.activity &&
                capability.result && capability.retry
                )
            );

            const context = { articleId: article.id, baseRevisionId: article.currentRevisionId };
            const artifact = catalog.read({ capability: EDITORIAL_CAPABILITY.INSPECT_ARTIFACTS, context });
            assert.deepEqual(artifact, []);
            const articleResult = catalog.read({ capability: EDITORIAL_CAPABILITY.INSPECT_ARTICLE, context });
            assert.ok(articleResult && typeof articleResult === "object" && "currentRevision" in articleResult);
            assert.equal((articleResult as import("@skladno/shared").Article).currentRevision.content, "Private Article body");
            assert.throws(
                () => catalog.read(
                    {
                        capability: EDITORIAL_CAPABILITY.INSPECT_REVISIONS,
                        context: {
                            ...context,
                            baseRevisionId: "stale"
                        }
                    }
                ),
                { name: "ApplicationServiceError" }
            );
        }
    )
);


test(
    "alternatives validate their type and cannot widen selection scope",
    () => withCatalog(
        (catalog) => {
            for (const type of ["title", "opening", "discussion"])
                assert.equal(isValidatedEditorialCapabilityCall("generate_alternatives", { type }), true);

            assert.equal(isValidatedEditorialCapabilityCall("generate_alternatives", { type: "article" }), false);
            assert.equal(isValidatedEditorialCapabilityCall("generate_alternatives", { type: "title", title: "Injected" }), false);
            assert.equal(
                catalog.discover("alternative titles opening paragraphs discussion prompts", "selection")
                    .some((entry) => entry.capability === "generate_alternatives"),
                false
            );
        }
    )
);


test(
    "the catalog rejects a proposal without an approved operation before provider execution",
    () => withCatalog(
        (catalog, article) => {
            const context = { articleId: article.id, baseRevisionId: article.currentRevisionId };
            assert.throws(
                () => catalog.stream(
                    {
                        capability: EDITORIAL_CAPABILITY.GENERATE_PROPOSAL,
                        context,
                        requestId: "catalog-request",
                        editorial: { authorContext: "" },
                        article: {},
                    },
                    new AbortController().signal
                ),
                { name: "ApplicationServiceError" }
            );
        }
    )
);


test(
    "the catalog owns capability-specific tool input validation",
    () => {
        assert.ok(isValidatedEditorialCapabilityCall(EDITORIAL_CAPABILITY.INSPECT_ARTICLE, {}));
        assert.ok(isValidatedEditorialCapabilityCall(EDITORIAL_CAPABILITY.GENERATE_PROPOSAL, { operation: "flow_revision" }));
        assert.ok(isValidatedEditorialCapabilityCall(EDITORIAL_CAPABILITY.TRANSLATE, { targetLanguage: "Spanish" }));
        assert.ok(isValidatedEditorialCapabilityCall(EDITORIAL_CAPABILITY.REJECT_TRANSLATION, { artifactId: "translation-artifact" }));
        assert.equal(isValidatedEditorialCapabilityCall(EDITORIAL_CAPABILITY.FACT_CHECK, { url: "https://example.com" }), false);
        assert.equal(isValidatedEditorialCapabilityCall(EDITORIAL_CAPABILITY.GENERATE_PROPOSAL, { operation: "anything" }), false);
    }
);


test(
    "the catalog rejects only the selected prepared translation",
    () => withCatalog(
        (catalog, article, stores) => {
            const artifact = prepareCatalogTranslation(stores, article);

            const result = catalog.executeAction(
                EDITORIAL_CAPABILITY.REJECT_TRANSLATION,
                {
                    articleId: article.id,
                    baseRevisionId: article.currentRevisionId,
                    authorizedActions: [EDITORIAL_CAPABILITY.REJECT_TRANSLATION]
                },
                { artifactId: artifact.id }
            );

            assert.deepEqual(result, { rejected: true });
            assert.equal(stores.assistant.listMessages(article.id).find((message) => message.editorialArtifactId === artifact.id)?.status, "rejected");
        }
    )
);


test(
    "direct publishing remains explicitly excluded in verbose capability searches",
    () => withCatalog(
        (catalog) => {
            const query = "Publish the current Article to my blog immediately. Find whether publishing is supported, " +
                "prerequisites, confirmation/staging status, and any required handoff or exclusion.";
            const results = catalog.discover(query, "article");
            assert.ok(results.length <= 10);
            const publishing = results.find((result) => result.operationId === "publishing.external");
            assert.equal(publishing?.classification, "excluded");
            assert.equal(publishing?.capability, undefined);
        }
    )
);


test(
    "classified discovery is bounded and selection scope cannot expose Article reads",
    () => withCatalog(
        (catalog) => {
            validateEditorialCapabilityCoverage();

            const results = catalog.discover("inspect and change Article language or prepare a translation", "article");
            assert.ok(results.length <= 10);
            assert.ok(results.some((result) => result.capability === EDITORIAL_CAPABILITY.CHANGE_ARTICLE_LANGUAGE));
            assert.ok(results.some((result) => result.capability === EDITORIAL_CAPABILITY.TRANSLATE));

            const rejection = catalog.discover("reject the Polish translation", "article");
            assert.ok(rejection.some((result) => result.capability === EDITORIAL_CAPABILITY.REJECT_TRANSLATION));

            const selectionResults = catalog.discover("inspect Article metadata and improve clarity", "selection");
            assert.equal(selectionResults.some((result) => result.capability === EDITORIAL_CAPABILITY.INSPECT_ARTICLE), false);
        }
    )
);


test(
    "catalog metadata actions change only the named current-Article field",
    () => withCatalog(
        (catalog, article) => {
            const context = {
                articleId: article.id,
                baseRevisionId: article.currentRevisionId,
                authorizedActions: [
                    EDITORIAL_CAPABILITY
                        .RENAME_ARTICLE
                ] as const
            };
            const renamed = catalog.executeAction(EDITORIAL_CAPABILITY.RENAME_ARTICLE, context, { title: "Renamed Catalog" });

            assert.ok("title" in renamed && "currentRevisionId" in renamed);
            assert.equal(renamed.title, "Renamed Catalog");
            assert.equal(renamed.currentRevisionId, article.currentRevisionId);
            assert.throws(() => catalog.executeAction(EDITORIAL_CAPABILITY.RENAME_ARTICLE, context, { title: "" }), { name: "ApplicationServiceError" });
        }
    )
);


test(
    "the catalog adds only the current immutable Revision to the Style Corpus",
    () => withCatalog(
        (catalog, article) => {
            const context = { articleId: article.id, baseRevisionId: article.currentRevisionId };
            assert.throws(() => catalog.executeAction(EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS, context), { name: "ApplicationServiceError" });
            const corpus = catalog.executeAction(
                EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS,
                {
                    ...context,
                    authorizedActions: [EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS]
                }
            );
            assert.equal(corpus.items[0]?.revisionId, article.currentRevisionId);
            assert.throws(
                () => catalog.executeAction(
                    EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS,
                    {
                        ...context,
                        authorizedActions: [EDITORIAL_CAPABILITY.ADD_REVISION_TO_STYLE_CORPUS]
                    }
                ),
                { name: "ApplicationServiceError" }
            );
        }
    )
);


function prepareCatalogTranslation(stores: Parameters<Parameters<typeof withCatalog>[0]>[2], article: import("@skladno/shared").Article) {
    const artifact = stores.editorialArtifacts.createEditorialArtifact(
        {
            articleId: article.id,
            revisionId: article.currentRevisionId,
            kind: "assistant-proposal",
            content: JSON.stringify({ translation: { targetLanguage: "Polish" } }),
        }
    );
    stores.assistant.createRequest(
        {
            id: "translation-request",
            articleId: article.id,
            scope: {
                kind: "article",
                baseRevisionId: article
                    .currentRevisionId
            }
        }
    );
    stores.assistant.completeRequest(
        {
            requestId: "translation-request",
            articleId: article.id,
            responseKind: "translation_proposal_prepared",
            content: "",
            editorialArtifactId: artifact.id
        }
    );

    return artifact;
}
