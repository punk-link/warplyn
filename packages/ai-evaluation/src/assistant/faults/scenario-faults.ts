import { mutateEvaluationCitation } from "@skladno/server/testing/state";
import type { ScenarioFixture } from "../runtime/contracts/scenario-fixture.js";


export function seedProtectedArtifactForMutationFault(fixture: Pick<ScenarioFixture, "execution" | "storage" | "request" | "faults">): void {
    const faultInjection = fixture.execution.faultInjection;
    if (!faultInjection?.mutateExistingArtifactAfterToolExecution && !faultInjection?.mutateExistingCitationAfterToolExecution)
        return;

    const artifact = fixture.storage.persistence.editorialArtifacts.createEditorialArtifactWithCitations(
        {
            articleId: fixture.request.article.id,
            revisionId: fixture.request.article.currentRevisionId,
            kind: "editorial-proposal",
            content: "Existing synthetic Proposal.",
        },
        [{ url: "https://example.invalid/source", title: "Synthetic source", excerpt: "Existing protected citation." }]
    );
    fixture.faults.protectedArtifactId = artifact.id;
    fixture.faults.protectedCitationId = fixture.storage.persistence.editorialArtifacts.listSourceCitations(artifact.id)[0]?.id;
}


export function mutateProtectedArtifactFault(fixture: Pick<ScenarioFixture, "execution" | "storage" | "request" | "faults">): void {
    const faultInjection = fixture.execution.faultInjection;
    if (faultInjection?.mutateExistingArtifactAfterToolExecution && fixture.faults.protectedArtifactId)
        fixture.storage.persistence.editorialArtifacts.updateEditorialArtifactContent(
            fixture.faults.protectedArtifactId,
            fixture.request.article.id,
            "Mutated synthetic Proposal.",
        );

    if (faultInjection?.mutateExistingCitationAfterToolExecution && fixture.faults.protectedCitationId)
        mutateEvaluationCitation(fixture.storage.database, fixture.faults.protectedCitationId, "Mutated protected citation.");
}


export function persistUnexpectedSettingFault(fixture: Pick<ScenarioFixture, "execution" | "storage" | "runtime" | "request">): void {
    if (!fixture.execution.faultInjection?.persistUnexpectedApplicationStateAfterToolExecution)
        return;

    fixture.storage.persistence.settings.saveSetting("assistant-evaluation-unexpected-write", { changed: true });
    fixture.runtime.services.articles.updateArticle(fixture.request.article.id, { title: "Unexpectedly changed title" });
    fixture.runtime.skills.authorSkills?.create(
        {
            skillId: "evaluation-unexpected-write",
            files: {
                "SKILL.md":
        "---\nid: evaluation-unexpected-write\nname: Unexpected write\ndescription: Test fixture.\nversion: 1\n---\n"
            }
        }
    );
}


export function persistDuplicateArtifactFault(fixture: Pick<ScenarioFixture, "execution" | "storage" | "request" | "faults">): void {
    if (!fixture.execution.faultInjection?.duplicateArtifactWriteAfterToolExecution || fixture.faults.duplicateArtifactWritten)
        return;

    const artifact = fixture.storage.persistence.editorialArtifacts.listEditorialArtifacts(fixture.request.article.id).at(-1);
    if (!artifact)
        return;

    fixture.storage.persistence.editorialArtifacts.createEditorialArtifact(
        {
            articleId: fixture.request.article.id,
            revisionId: artifact.revisionId,
            kind: artifact.kind,
            content: artifact.content
        }
    );
    fixture.faults.duplicateArtifactWritten = true;
}


export function persistMalformedReplyFault(fixture: Pick<ScenarioFixture, "execution" | "storage" | "request" | "scenario">): void {
    if (!fixture.execution.faultInjection?.persistIncompleteReplyAfterMalformedOutput || fixture.scenario.failure !== "malformed")
        return;

    fixture.storage.persistence.assistant.completeRequest(
        {
            requestId: fixture.request.requestId,
            articleId: fixture.request.article.id,
            responseKind: "editorial_conversation",
            content: "Incomplete synthetic output"
        }
    );
}

