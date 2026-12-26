import type { TestPersistence } from "../../../../../test-support/test-persistence.js";
import assert from "node:assert/strict";
import test from "node:test";
import { APPLICATION_ERROR, type Article } from "@skladno/shared";
import { withRepository } from "../repositories.test-utils.js";


// Product scenarios: history-and-publishing.translation-result-acceptance
test(
    "same-Revision translation artifacts recover independently and exact acceptance preserves history",
    () => withRepository(
        (repositories, _close, database) => {
            const { source, target } = createTranslationPair(repositories);
            const artifacts = ["First Spanish", "Second Spanish"].map(
                (content, index) => {
                    return createPreparedTranslation(repositories, source, content, index);
                }
            );
            const first = artifacts[0]!;
            const second = artifacts[1]!;
            assertIndependentTranslationMessages(repositories, source.id);
            const accepted = assertAcceptedRefresh(repositories, target, first);
            assertIndependentEdition(repositories, source, first);
            repositories.assistant.rejectTranslation(source.id, second.id);
            const recovered = repositories.assistant.listMessages(source.id).filter((message) => message.translation);
            assert.equal(recovered.find((message) => message.editorialArtifactId === first.id)?.status, "completed");
            assert.equal(recovered.find((message) => message.editorialArtifactId === second.id)?.status, "rejected");
            assert.equal(repositories.editorialArtifacts.getEditorialArtifact(second.id, source.id), undefined);
            database.prepare("UPDATE editorial_artifacts SET rejected_at = NULL WHERE id = ?").run(second.id);
            assert.throws(
                () => repositories.articles.acceptProposal(
                    target.id,
                    {
                        baseRevisionId: accepted.id,
                        content: "Second Spanish",
                        provenance: {},
                        translationRefresh: { editorialArtifactId: second.id }
                    }
                ),
                { message: APPLICATION_ERROR.INVALID_REQUEST }
            );
            assert.throws(
                () => repositories.articles.createArticle(
                    {
                        title: "Rejected edition",
                        content: "Second Spanish",
                        language: "es",
                        sourceArticleId: source.id,
                        sourceRevisionId: source.currentRevisionId,
                        provenance: {
                            kind: "accepted-translation",
                            editorialArtifactId: second.id
                        }
                    }
                ),
                { message: APPLICATION_ERROR.INVALID_REQUEST }
            );
            assert.equal(repositories.articles.getArticle(target.id)?.currentRevisionId, accepted.id);
            assert.equal(repositories.articles.listRevisions(target.id).length, 2);
        }
    )
);


function createTranslationPair(repositories: TestPersistence) {
    const source = repositories.articles.createArticle({ title: "Source", content: "Unchanged source", language: "en" });
    const target = repositories.articles.createArticle(
        {
            title: "Spanish edition",
            content: "Original translation",
            language: "es",
            sourceArticleId: source.id,
            sourceRevisionId: source.currentRevisionId
        }
    );
    return { source, target };
}


function createTranslationRequest(repositories: TestPersistence, source: Pick<Article, "id" | "currentRevisionId">, index: number) {
    const request = repositories.assistant.createRequest(
        {
            id: `translation-${index}`,
            articleId: source.id,
            scope: {
                kind: "article",
                baseRevisionId: source.currentRevisionId
            },
            explicitSkillId: "translation"
        }
    );
    repositories.assistant.resolveRequest(request.id, "translation", "explicit");
    return request;
}


function createPreparedTranslation(repositories: TestPersistence, source: Pick<Article, "id" | "currentRevisionId">, content: string, index: number) {
    const request = createTranslationRequest(repositories, source, index);
    const artifact = repositories.editorialArtifacts.createEditorialArtifact(
        {
            articleId: source.id,
            revisionId: source
                .currentRevisionId,
            kind: "assistant-proposal",
            content: JSON.stringify(
                {
                    proposal: content,
                    translation: {
                        targetLanguage: "Spanish",
                        protectedSpans: []
                    }
                }
            )
        }
    );
    repositories.assistant.completeRequest(
        {
            requestId: request.id,
            articleId: source.id,
            skillId: "translation",
            responseKind: "translation_proposal_prepared",
            content: "",
            editorialArtifactId: artifact.id
        }
    );

    return artifact;
}


function assertAcceptedRefresh(repositories: TestPersistence, target: Pick<Article, "id" | "currentRevisionId">, first: { id: string }) {
    const accepted = repositories.articles.acceptProposal(
        target.id,
        {
            baseRevisionId: target.currentRevisionId,
            content: "First Spanish",
            provenance: {},
            translationRefresh: { editorialArtifactId: first.id }
        }
    );
    assert.equal(accepted.content, "First Spanish");
    assert.equal(accepted.provenance.editorialArtifactId, first.id);
    assert.equal(repositories.articles.getRevision(target.id, target.currentRevisionId)?.content, "Original translation");

    return accepted;
}


function assertIndependentEdition(repositories: TestPersistence, source: Pick<Article, "id" | "currentRevisionId">, first: { id: string }) {
    const independent = repositories.articles.createArticle(
        {
            title: "Another edition",
            content: "First Spanish",
            language: "es",
            sourceArticleId: source.id,
            sourceRevisionId: source.currentRevisionId,
            provenance: {
                kind: "accepted-translation",
                editorialArtifactId: first.id
            }
        }
    );
    assert.equal(independent.currentRevision.provenance.editorialArtifactId, first.id);
}


function assertIndependentTranslationMessages(repositories: TestPersistence, sourceId: string) {
    const messages = repositories.assistant.listMessages(sourceId).filter((message) => message.translation);
    assert.deepEqual(messages.map((message) => message.translation?.content), ["First Spanish", "Second Spanish"]);
    assert.equal(new Set(messages.map((message) => message.requestId)).size, 2);
    assert.equal(repositories.articles.listRevisions(sourceId).length, 1);

}
