import type { TestPersistence } from "../../../../test-support/test-persistence.js";
import type { Article } from "@skladno/shared";
import { sendJson } from "../send-json.test-utils.js";
import assert from "node:assert/strict";
import test from "node:test";
import { withService } from "../editorial-integration.test-utils.js";

// Product scenarios: editorial-workflows.typography-local-review

test(
    "local review requires applicable language rules and translations use their own saved conventions",
    () =>
        withService(
            undefined,
            async (baseUrl, repositories) => {
                const corpus = repositories.styleCorpus;
                const { source, target, unknown } = prepareTypographyLanguages(repositories);
                const review = (articleId: string) =>
                    sendJson(
                        `${baseUrl}/api/articles/${articleId}/editorial`,
                        {
                            requestId: crypto.randomUUID(),
                            operation: "style_review",
                            reviewMode: "typography",
                        }
                    );
                await assertMissingTypographyRules(review, [target, unknown], repositories);

                corpus.setTypographyConfiguration(
                    {
                        language: "ru",
                        preferences: {
                            rules: [{ id: "quotes", definition: { kind: "quotes", outer: "guillemets", nested: "curly" } }],
                            disabled: [],
                        }
                    }
                );
                await assertRussianTypographyReview(review, repositories, target.id, source.id);
                const invalid = await sendJson(
                    `${baseUrl}/api/style-corpus/typography-configuration`,
                    { language: "en", preferences: { preset: { id: "en-US", version: 1 }, rules: [], disabled: [] } },
                    "PUT",
                );
                assert.equal(invalid.status, 400);
                const missing = await fetch(`${baseUrl}/api/articles/missing/typography`);
                assert.equal(missing.status, 404);
                const regional = await sendJson(`${baseUrl}/api/articles`, { title: "Regional", content: "Bonjour !", language: "FR-fr" });
                assert.equal(regional.status, 201);
                assert.equal((await regional.json()).language, "fr-FR");
            }
        )
);


function prepareTypographyLanguages(repositories: TestPersistence) {
    const corpus = repositories.styleCorpus;
    corpus.setTypographyConfiguration(
        {
            language: "en",
            preferences: {
                rules: [{ id: "dots", definition: { kind: "ellipsis", form: "…" } }],
                disabled: [],
            }
        }
    );
    const source = repositories.articleService.createArticle({ title: "Source", content: "Wait...", language: "en" });
    const target = repositories.articleService.createArticle(
        {
            title: "Target",
            content: "Подождите...",
            language: "ru",
            sourceArticleId: source.id,
        }
    );
    const unknown = repositories.articleService.createArticle({ title: "Unknown", content: "Wait..." });

    return { source, target, unknown };
}


async function assertMissingTypographyRules(review: (id: string) => Promise<Response>, articles: Article[], repositories: TestPersistence) {
    for (const article of articles) {
        const response = await review(article.id);
        const stream = await response.text();
        const errorcodeTypographyRulesPattern = /"errorCode":"typography_rules_required"/u;
        assert.match(stream, errorcodeTypographyRulesPattern);
        const typeCompletedPattern = /"type":"completed"/u;
        assert.doesNotMatch(stream, typeCompletedPattern);
        assert.equal(repositories.editorialArtifacts.listEditorialArtifacts(article.id).length, 0);
    }


}


async function assertRussianTypographyReview(review: (id: string) => Promise<Response>, repositories: TestPersistence, targetId: string, sourceId: string) {
    const response = await review(targetId);
    assert.equal(response.status, 200);
    await response.text();
    const artifact = repositories.editorialArtifacts.listEditorialArtifacts(targetId)[0]!;
    const metadata = JSON.parse(artifact.content);
    assert.equal(metadata.styleReview.typography.capture.language, "ru");
    assert.equal(metadata.proposal, "Подождите...");
    assert.equal(metadata.styleReview.typography.rules[0].id, "quotes");
    assert.equal(repositories.articles.getArticle(sourceId)?.currentRevision.content, "Wait...");

}
