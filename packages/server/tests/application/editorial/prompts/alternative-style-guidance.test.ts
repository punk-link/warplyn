import assert from "node:assert/strict";
import test from "node:test";
import { getAlternativeStyleGuidance } from "../../../../src/application/editorial/contracts/alternative-style-guidance.js";

test(
    "alternative guidance includes current rules and compact traits without writing samples or evidence",
    () => {
        const guidance = getAlternativeStyleGuidance(
            {
                getArticleStyleRules: (id) => {
                    assert.equal(id, "article");
                    return "Use open-ended questions.";
                },
                getStyleCorpus: () => ({
                    rules: "Keep titles factual.",
                    items: [],
                    status: "ready",
                    profile: {
                        version: 1,
                        corpusItemCount: 1,
                        characterCount: 200,
                        confidence: "low",
                        contributorIds: ["PRIVATE_SOURCE_ID"],
                        traits: [{ id: "trait", label: "Conversational", evidence: "PRIVATE_SAMPLE_QUOTE" }],
                        phrasesToAvoid: ["Click here"],
                        rules: { manual: "Old snapshot", typography: [] },
                        updatedAt: "2026-11-29",
                    }
                }),
            },
            "article"
        );
        assert.deepEqual(
            guidance,
            {
                globalRules: "Keep titles factual.",
                articleRules: "Use open-ended questions.",
                learnedTraits: ["Conversational"],
                phrasesToAvoid: ["Click here"],
                confidence: "low"
            }
        );
        assert.equal(JSON.stringify(guidance).includes("PRIVATE_"), false);
    }
);
