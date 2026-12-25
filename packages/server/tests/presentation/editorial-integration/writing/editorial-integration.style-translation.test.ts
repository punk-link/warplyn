import assert from "node:assert/strict";
import test from "node:test";
import { EDITORIAL_OPERATION, HTTP_METHOD } from "@skladno/shared";
import { EDITORIAL_ENGINE_EVENT } from "../../../../src/application/editorial/engine/editorial-engine-events.js";
import { FixtureEngine, withService } from "../editorial-integration.test-utils.js";

// Product scenarios: editorial-workflows.translation-preserves-source
test(
    "translation applies target typography without source Article overrides",
    async () => {
        const engine = new FixtureEngine(
            [{
                type: EDITORIAL_ENGINE_EVENT.COMPLETED,
                responseId: "dash-translation",
                text: "An email—of course. `a—b`",
                translation: { targetLanguage: "English", protectedSpans: ["`a—b`"], title: "Email" },
            }]
        );
        await withService(
            engine,
            async (baseUrl, repositories) => {
                repositories.styleCorpus.setTypographyConfiguration(
                    {
                        language: "en",
                        preferences: {
                            rules: [{ id: "dash", definition: { kind: "dash", mark: "—", spacing: "space" } }],
                            disabled: [],
                        }
                    }
                );
                const source = repositories.articleService.createArticle({ title: "Source", content: "Source text", language: "ru" });
                repositories.styleCorpus.setTypographyConfiguration(
                    {
                        articleId: source.id,
                        language: "ru",
                        preferences: {
                            rules: [{ id: "dash", definition: { kind: "dash", mark: "—", spacing: "none" } }],
                            disabled: [],
                        }
                    }
                );
                for (const targetLanguage of ["English", "German"]) {
                    const response = await fetch(
                        `${baseUrl}/api/articles/${source.id}/editorial`,
                        {
                            method: HTTP_METHOD.POST,
                            headers: { "content-type": "application/json" },
                            body: JSON.stringify({ requestId: crypto.randomUUID(), operation: "translation", targetLanguage }),
                        }
                    );
                    const body = await response.text();
                    assert.ok(body.includes(targetLanguage === "English" ? "An email — of course. `a—b`" : "An email—of course. `a—b`"), body);
                }

                assert.equal(repositories.articles.getArticle(source.id)?.currentRevision.content, "Source text");
                const proposals = repositories.editorialArtifacts.listEditorialArtifacts(source.id).map((artifact) => JSON.parse(artifact.content).proposal);
                assert.ok(proposals.includes("An email — of course. `a—b`"));
            }
        );
    }
);

test(
    "style review uses a compact local profile and saves cited findings as a proposal",
    async () => {
        const engine = new FixtureEngine(
            [
                {
                    type: EDITORIAL_ENGINE_EVENT.COMPLETED,
                    responseId: "resp-style-1",
                    text: "A concise proposal.",
                    styleReview: {
                        findings: [{
                            divergence: "The draft uses long paragraphs.",
                            suggestion: "Split the opening paragraph.",
                            traitIds: ["structure"],
                        }],
                    },
                },
            ]
        );

        await withService(
            engine,
            async (baseUrl, repositories) => {
                repositories.styleCorpus.addStyleCorpusItem({ name: "Published sample", content: "I write short sentences.\n\nI keep paragraphs brief." });
                repositories.styleCorpus.rebuildStyleProfile();
                const article = repositories.articleService.createArticle({ title: "Draft", content: "A long draft" });
                repositories.styleCorpus.setArticleStyleRules(article.id, "Use active voice.");
                const response = await fetch(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "style-request", operation: EDITORIAL_OPERATION.STYLE_REVIEW }),
                    }
                );
                const body = await response.text();
                const artifact = repositories.editorialArtifacts.listEditorialArtifacts(article.id)[0]!;

                const textConciseProposalPattern = /"text":"A concise proposal."/;
                assert.match(body, textConciseProposalPattern);
                const traitidsStructurePattern = /"traitIds":\["structure"\]/;
                assert.match(body, traitidsStructurePattern);
                assert.equal(engine.requests[0]!.styleProfile?.traits.some((trait) => trait.id === "structure"), true);
                assert.equal(engine.requests[0]?.articleTitle, "Draft");
                assert.deepEqual(
                    JSON.parse(artifact.content).findings,
                    [{
                        divergence: "The draft uses long paragraphs.",
                        suggestion: "Split the opening paragraph.",
                        traitIds: ["structure"],
                    }]
                );
                assert.equal(JSON.parse(artifact.content).articleStyleRules, "Use active voice.");
                assert.equal(JSON.parse(artifact.content).styleProfile.version, 1);
                assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "A long draft");
            }
        );
    }
);


test(
    "translation carries its target language, preserves the source, and records review metadata",
    async () => {
        const engine = new FixtureEngine(
            [{
                type: EDITORIAL_ENGINE_EVENT.COMPLETED,
                responseId: "translation-1",
                text: "Ejecuta `npm test` en https://example.com.",
                translation: {
                    targetLanguage: "Spanish",
                    protectedSpans: ["`npm test`", "https://example.com"],
                    title: "Fuente",
                },
            }]
        );

        await withService(
            engine,
            async (baseUrl, repositories) => {
                const source = repositories.articleService.createArticle({ title: "Source", content: "Run `npm test` at https://example.com." });
                const response = await fetch(
                    `${baseUrl}/api/articles/${source.id}/editorial`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({ requestId: "translation-request", operation: EDITORIAL_OPERATION.TRANSLATION, targetLanguage: "Spanish" }),
                    }
                );
                const body = await response.text();
                const artifact = repositories.editorialArtifacts.listEditorialArtifacts(source.id)[0]!;
                const translated = repositories.articleService.createArticle(
                    {
                        title: "Source — Spanish",
                        content: "Ejecuta `npm test` en https://example.com.",
                        language: "es",
                        sourceArticleId: source.id,
                        sourceRevisionId: source.currentRevisionId,
                        provenance: { kind: "accepted-translation", targetLanguage: "Spanish" },
                    }
                );

                const targetlanguageSpanishPattern = /"targetLanguage":"Spanish"/;
                assert.match(body, targetlanguageSpanishPattern);
                assert.equal(engine.requests[0]?.targetLanguage, "Spanish");
                assert.equal(engine.requests[0]?.articleTitle, "Source");
                assert.equal(repositories.articles.getArticle(source.id)?.currentRevision.content, "Run `npm test` at https://example.com.");
                assert.deepEqual(
                    JSON.parse(artifact.content).translation,
                    {
                        targetLanguage: "Spanish",
                        protectedSpans: ["`npm test`", "https://example.com"],
                        title: "Fuente",
                    }
                );
                assert.equal(translated.language, "es");
                assert.equal(translated.sourceArticleId, source.id);
                assert.equal(translated.sourceRevisionNumber, 1);
                assert.equal(repositories.articles.restoreRevision(translated.id, translated.currentRevisionId).content, translated.currentRevision.content);
            }
        );
    }
);


test(
    "a source change during translation generation discards the output without changing accepted translations",
    async () => {
        const engine = new FixtureEngine(
            [{
                type: EDITORIAL_ENGINE_EVENT.COMPLETED,
                responseId: "translation",
                text: "Nueva versión",
                translation: { targetLanguage: "Spanish", protectedSpans: [] }
            }]
        );
        let started: () => void = () => undefined;
        let release: () => void = () => undefined;
        const generating = new Promise<void>(
            (resolve) => {
                started = resolve;
            }
        );
        const blocked = new Promise<void>(
            (resolve) => {
                release = resolve;
            }
        );
        const stream = engine.stream.bind(engine);
        engine.stream = async function* (request) {
            started();
            await blocked;
            yield* stream(request);
        };
        await withService(
            engine,
            async (baseUrl, repositories) => {
                const source = repositories.articles.createArticle({ title: "Source", content: "Original", language: "en" });
                const target = repositories.articles.createArticle(
                    {
                        title: "Spanish",
                        content: "Original español",
                        language: "es",
                        sourceArticleId: source.id,
                        sourceRevisionId: source.currentRevisionId
                    }
                );
                const response = fetch(
                    `${baseUrl}/api/articles/${source.id}/assistant/requests`,
                    {
                        method: HTTP_METHOD.POST,
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify(
                            {
                                kind: "new",
                                requestId: "translation-race",
                                authorMessage: "",
                                explicitSkillId: "translation",
                                targetLanguage: "Spanish",
                                scope: { kind: "article", baseRevisionId: source.currentRevisionId }
                            }
                        ),
                    }
                );
                await generating;
                repositories.articles.saveRevision(source.id, { baseRevisionId: source.currentRevisionId, content: "Changed source" });
                release();
                const body = await (await response).text();
                const revisionConflictPattern = /revision_conflict/;
                assert.match(body, revisionConflictPattern);
                assert.equal(repositories.editorialArtifacts.listEditorialArtifacts(source.id).length, 0);
                assert.deepEqual(repositories.articles.getArticle(target.id), target);
            }
        );
    }
);
