import assert from "node:assert/strict";
import test from "node:test";
import {
    editorialCapabilityDefinitions,
    editorialOperationClassifications,
} from "../../../../../src/application/assistant/capabilities/definitions/editorial-capability-registry.js";
import { EDITORIAL_CAPABILITY } from "../../../../../src/application/assistant/capabilities/definitions/editorial-capability-id.js";
import { editorialCapabilitySchemas } from "../../../../../src/application/capabilities/contracts/editorial-capability-schemas.js";
import { isValidatedEditorialCapabilityCall } from "../../../../../src/application/assistant/capabilities/definitions/editorial-capability-validation.js";

test(
    "every capability has one definition and a matching authority classification",
    () => {
        assert.equal(new Set(editorialCapabilityDefinitions.map(({ id }) => id)).size, editorialCapabilityDefinitions.length);
        assert.deepEqual(editorialCapabilityDefinitions.map(({ id }) => id).sort(), Object.values(EDITORIAL_CAPABILITY).sort());
        assert.equal(new Set(editorialOperationClassifications.map(({ id }) => id)).size, editorialOperationClassifications.length);
        for (const definition of editorialCapabilityDefinitions) {
            const classifications = editorialOperationClassifications.filter((entry) => "capability" in entry && entry.capability === definition.id);
            assert.equal(classifications.length, 1, definition.id);
            assert.equal(classifications[0]?.kind, `callable-${definition.execution}`);
            assert.ok(editorialCapabilitySchemas[definition.input], definition.id);
            assert.equal(definition.retry, definition.execution === "read" ? "transient-read" : "never");
        }

        for (const classification of editorialOperationClassifications) {
            if (classification.kind === "workspace-handoff" || classification.kind === "excluded") {
                assert.ok(classification.reason);
                assert.equal("capability" in classification, false);
            }
        }
    }
);

test(
    "noncallable operations retain the complete independent authority inventory",
    () => {
        const handoffs = editorialOperationClassifications
            .filter((entry) => entry.kind === "workspace-handoff")
            .map((entry) => [entry.id, entry.destination])
            .sort();
        assert.deepEqual(
            handoffs,
            [
                ["typography.manage", "style-profile"],
                ["typography.check", "style-profile"],
                ["article.create", "article-library"],
                ["article.delete", "article-library"],
                ["draft.mutate", "write"],
                ["revision.restore", "revisions"],
                ["assistant.reply-apply", "write"],
                ["proposal.decide", "proposal"],
                ["fact-check.resolve", "fact-check"],
                ["style-corpus.manage", "style-profile"],
                ["translation.create-linked", "translations"],
                ["publishing.copy", "article-status"],
                ["workspace.open-view", "write"],
            ].sort()
        );
        assert.deepEqual(
            editorialOperationClassifications
                .filter((entry) => entry.kind === "excluded")
                .map((entry) => entry.id).sort(),
            [
                "library.search",
                "fact-check.claim-selection",
                "publishing.profiles.manage",
                "publishing.external",
                "application.administration",
            ].sort()
        );
    }
);

test(
    "registered tool schemas and application validation reject identical invalid arguments",
    () => {
        for (const definition of editorialCapabilityDefinitions) {
            for (const input of [{ unexpected: "value" }, { title: " " }, { operation: "publish" }, { rules: 7 }]) {
                const accepted = editorialCapabilitySchemas[definition.input].safeParse(input).success;
                assert.equal(accepted, false, definition.id);
                assert.equal(isValidatedEditorialCapabilityCall(definition.id, input as unknown as Record<string, string>), accepted);
            }
        }

        assert.equal(isValidatedEditorialCapabilityCall("publish", {}), false);
    }
);

test(
    "registered schemas retain empty rule replacement and reject blank mutation values",
    () => {
        assert.equal(isValidatedEditorialCapabilityCall("set_article_style_rules", { rules: "" }), true);
        assert.equal(isValidatedEditorialCapabilityCall("rename_article", { title: "New title" }), true);
        assert.equal(isValidatedEditorialCapabilityCall("rename_article", { title: " " }), false);
        assert.equal(isValidatedEditorialCapabilityCall("rename_article", { title: "New title", extra: "value" }), false);
        assert.equal(isValidatedEditorialCapabilityCall("generate_finding_corrections", { findingIds: "one,,two" }), false);
    }
);
