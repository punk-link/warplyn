import type { TestPersistence } from "../../../../test-support/test-persistence.js";
import type { Article } from "@skladno/shared";
import { sendJson } from "../send-json.test-utils.js";
import assert from "node:assert/strict";
import test from "node:test";
import { EDITORIAL_OPERATION, HTTP_METHOD, REVISION_PROVENANCE_KIND } from "@skladno/shared";
import { EDITORIAL_ENGINE_EVENT } from "../../../../src/application/editorial/engine/events/editorial-engine-events.js";
import { persistFactCheckArtifact } from "../../../../src/application/editorial/fact-checking/persist-fact-check-artifact.js";
import { FixtureEngine, withService } from "../editorial-integration.test-utils.js";

const completion = { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId: "correction", text: "Corrected text." } as const;

// Product scenarios: editorial-workflows.fact-correction-proposal
// Product scenarios: editorial-workflows.finding-operations-preserve-article
// Product scenarios: history-and-publishing.fact-findings-advisory
test(
    "verified correction selection creates one reviewable Proposal and resolves only on acceptance",
    async () => {
        const engine = new FixtureEngine([completion]);
        await withService(
            engine,
            async (baseUrl, repositories) => {
                const { article, selectedId, otherId } = prepareCorrectionFindings(repositories);
                const correction = (ids: string[], revisionId = article.currentRevisionId) => sendJson(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        requestId: crypto.randomUUID(),
                        operation: EDITORIAL_OPERATION.FLOW_REVISION,
                        correctionSelection: { expectedRevisionId: revisionId, occurrenceIds: ids }
                    }
                );

                const invalidFactCorrectionSelectionPattern = /"errorCode":"fact_correction_selection_invalid"/;
                await assertInvalidCorrectionSelections(correction, engine, selectedId, otherId, invalidFactCorrectionSelectionPattern);

                const response = await correction([selectedId]);
                const typeCompletedPattern = /"type":"completed"/;
                assert.match(await response.text(), typeCompletedPattern);
                const proposal = assertPreparedCorrection(engine, repositories, article.id, selectedId);

                const acceptance = await assertCorrectionAcceptance(baseUrl, repositories, article, proposal.id);
                assert.match(
                    await (await correction([otherId], repositories.articles.getArticle(article.id)!.currentRevisionId)).text(),
                    invalidFactCorrectionSelectionPattern
                );
                assert.match(await (await correction([selectedId])).text(), invalidFactCorrectionSelectionPattern);
                const conflicted = await sendJson(`${baseUrl}/api/articles/${article.id}/proposal-acceptances`, acceptance);
                assert.equal(conflicted.status, 409);
                assert.equal(repositories.factChecks.listFactChecks(article.id)[0]!.findings[1]!.resolution, undefined);
            }
        );
    }
);

test(
    "resolved selections and direct correction resolution are rejected",
    async () => {
        const engine = new FixtureEngine([completion]);
        await withService(
            engine,
            async (baseUrl, repositories) => {
                const { article, id } = prepareDisputedArticle(repositories);
                repositories.factChecks.resolveFactCheckFinding(id, "accepted_as_written");
                const response = await sendJson(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        requestId: "resolved",
                        operation: EDITORIAL_OPERATION.FLOW_REVISION,
                        correctionSelection: {
                            expectedRevisionId: article.currentRevisionId,
                            occurrenceIds: [id]
                        }
                    }
                );
                const errorcodeFactCorrectionPattern = /"errorCode":"fact_correction_selection_invalid"/;
                assert.match(await response.text(), errorcodeFactCorrectionPattern);
                assert.equal(engine.requests.length, 0);
                const direct = await sendJson(
                    `${baseUrl}/api/articles/${article.id}/fact-checks/${id}/resolution`,
                    { resolution: "corrected_or_removed" },
                    HTTP_METHOD.PUT,
                );
                assert.equal(direct.status, 400);
            }
        );
    }
);


test(
    "a concurrent Revision blocks correction acceptance without resolving its Finding",
    async () => {
        const engine = new FixtureEngine([completion]);
        await withService(
            engine,
            async (baseUrl, repositories) => {
                const { article, id } = prepareDisputedArticle(repositories);
                await (await sendJson(
                    `${baseUrl}/api/articles/${article.id}/editorial`,
                    {
                        requestId: "correction",
                        operation: EDITORIAL_OPERATION.FLOW_REVISION,
                        correctionSelection: {
                            expectedRevisionId: article.currentRevisionId,
                            occurrenceIds: [id]
                        }
                    }
                )).text();
                const proposal = repositories.editorialArtifacts.listEditorialArtifacts(article.id).find((artifact) => artifact.kind === "editorial-proposal")!;
                repositories.articles.appendArticleRevision(article.id, "Author edit.", { kind: "author_draft", baseRevisionId: article.currentRevisionId });
                const response = await sendJson(
                    `${baseUrl}/api/articles/${article.id}/proposal-acceptances`,
                    {
                        baseRevisionId: article.currentRevisionId,
                        content: "Corrected text.",
                        provenance: {
                            kind: REVISION_PROVENANCE_KIND.ACCEPTED_PROPOSAL,
                            baseRevisionId: article.currentRevisionId,
                            editorialArtifactId: proposal.id,
                            wholeProposal: true
                        }
                    }
                );
                assert.equal(response.status, 409);
                assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "Author edit.");
                assert.equal(repositories.factChecks.listFactChecks(article.id)[0]!.findings[0]!.resolution, undefined);
            }
        );
    }
);


function prepareCorrectionFindings(repositories: TestPersistence) {
    const article = repositories.articleService.createArticle({ title: "Draft", content: "Wrong claim." });
    const { factCheck } = persistFactCheckArtifact(
        {
            artifacts: repositories.editorialArtifacts,
            factChecks: repositories.factChecks,
            articleId: article.id,
            revisionId: article.currentRevisionId,
            metadata: {},
            factCheck: {
                findings: [
                    { claim: "Wrong claim.", status: "disputed", rationale: "Source disagrees.", uncertainty: "Low", sources: [] },
                    { claim: "Other claim.", status: "unverifiable", rationale: "No source.", uncertainty: "High", sources: [] },
                ]
            },
        }
    );
    const selectedId = factCheck.findings[0]!.occurrenceId!;
    const otherId = factCheck.findings[1]!.occurrenceId!;

    return { article, selectedId, otherId };
}


async function assertInvalidCorrectionSelections(
    correction: (ids: string[], revisionId?: string) => Promise<Response>,
    engine: Pick<FixtureEngine, "requests">,
    selectedId: string,
    otherId: string,
    invalidFactCorrectionSelectionPattern: RegExp,
) {
    for (const ids of [["missing"], [selectedId, "missing"], [selectedId, selectedId], [otherId, selectedId, "missing"]]) {
        assert.match(await (await correction(ids)).text(), invalidFactCorrectionSelectionPattern);
        assert.equal(engine.requests.length, 0);
    }

    assert.match(await (await correction([selectedId], "other-revision")).text(), invalidFactCorrectionSelectionPattern);
    assert.equal(engine.requests.length, 0);


}


async function assertCorrectionAcceptance(baseUrl: string, repositories: TestPersistence, article: Article, proposalId: string) {
    const acceptance = {
        baseRevisionId: article.currentRevisionId,
        content: "Corrected text.",
        provenance: {
            kind: REVISION_PROVENANCE_KIND.ACCEPTED_PROPOSAL,
            baseRevisionId: article.currentRevisionId,
            editorialArtifactId: proposalId,
            wholeProposal: true
        },
    };
    const accepted = await sendJson(`${baseUrl}/api/articles/${article.id}/proposal-acceptances`, acceptance);
    assert.equal(accepted.status, 201);
    assert.equal(repositories.articles.getArticle(article.id)?.currentRevision.content, "Corrected text.");
    const findings = repositories.factChecks.listFactChecks(article.id)[0]!.findings;
    assert.equal(findings[0]!.resolution, "corrected_or_removed");
    assert.equal(findings[1]!.resolution, undefined);

    return acceptance;
}


function prepareDisputedArticle(repositories: TestPersistence) {
    const article = repositories.articleService.createArticle({ title: "Draft", content: "Claim." });
    const { factCheck } = persistFactCheckArtifact(
        {
            artifacts: repositories.editorialArtifacts,
            factChecks: repositories.factChecks,
            articleId: article.id,
            revisionId: article.currentRevisionId,
            metadata: {},
            factCheck: { findings: [{ claim: "Claim.", status: "disputed", rationale: "Contradicted.", uncertainty: "Low", sources: [] }] }
        }
    );
    const id = factCheck.findings[0]!.occurrenceId!;

    return { article, id };
}


function assertPreparedCorrection(engine: Pick<FixtureEngine, "requests">, repositories: TestPersistence, articleId: string, selectedId: string) {
    assert.equal(engine.requests.length, 1);
    const wrongClaimPattern = /Wrong claim\./;
    assert.match(engine.requests[0]!.authorContext, wrongClaimPattern);
    const proposal = repositories.editorialArtifacts.listEditorialArtifacts(articleId).find((artifact) => artifact.kind === "editorial-proposal")!;
    assert.deepEqual(JSON.parse(proposal.content).correctionSelection.occurrenceIds, [selectedId]);
    assert.equal(repositories.articles.getArticle(articleId)?.currentRevision.content, "Wrong claim.");
    assert.equal(repositories.factChecks.listFactChecks(articleId)[0]!.findings[0]!.resolution, undefined);

    return proposal;
}
