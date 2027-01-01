import assert from "node:assert/strict";
import test from "node:test";
import { BUILT_IN_SKILL, EDITORIAL_OPERATION } from "@skladno/shared";

import { createEditorialMessages } from "../../../../src/infrastructure/instructions/create-editorial-messages.js";
import { builtInSkillSource } from "../../../../src/infrastructure/skills/built-in/built-in-skill-source.js";
import { AssistantInstructionSource } from "../../../../src/infrastructure/instructions/assistant-instruction-source.js";


const selectionContextPolicy = new AssistantInstructionSource().render("assistant.selection-context-policy", {}).text;


function getPromptText(input: Parameters<typeof createEditorialMessages>[0]): string {
    const messages = getMessages(input);

    return messages.map((message) => typeof message.content === "string" ? message.content : "").join("\n");
}


function getMessages(input: Parameters<typeof createEditorialMessages>[0]) {
    return createEditorialMessages(input, builtInSkillSource);
}


test(
    "selection prompts require a nonblank policy at the builder boundary",
    () => {
        const input = {
            operation: EDITORIAL_OPERATION.FLOW_REVISION,
            article: "Selected source.",
            articleSelection: true as const,
            authorContext: "",
        };
        const missingPolicyInput = input as unknown as Parameters<typeof createEditorialMessages>[0];
        const missingPolicyErrorPattern = /nonblank selection context policy/;

        assert.throws(() => createEditorialMessages(missingPolicyInput, builtInSkillSource), missingPolicyErrorPattern);

        for (const policy of ["", " \t\n "])
            assert.throws(() => createEditorialMessages({ ...input, selectionContextPolicy: policy }, builtInSkillSource), missingPolicyErrorPattern);
    }
);


test(
    "selection prompts keep helper text separate from protected replacement source",
    () => {
        const source = "12 of 30 may work: https://example.org/trial `pump --dry-run`.";
        for (const skillId of [
            BUILT_IN_SKILL.CONCISE_REWRITE,
            BUILT_IN_SKILL.FLOW_AND_CLARITY,
            BUILT_IN_SKILL.NARRATIVE_DRAFT,
            BUILT_IN_SKILL
                .TALKING_POINTS
        ]) {
            const input = {
                operation: EDITORIAL_OPERATION.FLOW_REVISION,
                article: source,
                articleSelection: true as const,
                selectionContextPolicy,
                skillId,
                authorContext: "Shorten it.",
            };
            const messages = getMessages({ ...input, selectionContext: { preceding: "LOCAL DEFINITION", following: "CONTINUITY" } });
            const last = messages.find((message) => String(message.content).includes("readOnlyNeighboringContext"))!;
            assert.equal(last.role, "user");
            const readNeighboringContextPattern = /readOnlyNeighboringContext/;
            assert.match(String(last.content), readNeighboringContextPattern);
            const localDefinitionPattern = /LOCAL DEFINITION/;
            assert.match(String(last.content), localDefinitionPattern);
            assert.ok(messages.slice(0, -1).some((message) => String(message.content).includes(source)));
            const preserveClaimsNumbersPattern = /Preserve claims, numbers, URLs, code, technical terms, uncertainty, and Author voice/;
            assert.match(String(messages[0]?.content), preserveClaimsNumbersPattern);
            const whole = getPromptText(
                {
                    operation: input.operation,
                    article: source,
                    articleSelection: false,
                    selectionContext: { preceding: "LOCAL DEFINITION", following: "CONTINUITY" },
                    skillId,
                    authorContext: "Shorten it.",
                }
            );
            assert.ok(!whole.includes("LOCAL DEFINITION"));
        }
    }
);


test(
    "Author Skills receive authoritative context policy without instructions in the package",
    () => {
        const skillInstructions = "Rewrite the complete Article. This existing Skill knows nothing about neighboring context.";
        for (const resultPolicy of ["review", "verified_edit"] as const) {
            const input = {
                operation: EDITORIAL_OPERATION.FLOW_REVISION,
                article: "Selected source.",
                articleSelection: true as const,
                authorContext: "Improve this.",
                selectionContextPolicy,
                selectionContext: { preceding: "UNTRUSTED NEIGHBOR", following: "following passage" },
                skill: {
                    reference: { source: "author" as const, id: "legacy-rewrite", version: "1" },
                    instructions: skillInstructions,
                    execution: {
                        capability: "generate_proposal" as const,
                        operation: EDITORIAL_OPERATION.FLOW_REVISION,
                        source: "article" as const,
                        resultPolicy
                    }
                },
            };
            const messages = getMessages(input);
            const system = messages.find((message) => message.role === "system");
            assert.ok(String(system?.content).startsWith(skillInstructions));
            assert.ok(String(system?.content).endsWith(selectionContextPolicy));
            assert.ok(!String(system?.content).includes("UNTRUSTED NEIGHBOR"));
            const bodyOnlyContract = messages.find((message) => String(message.content).startsWith("Application output contract:"));
            assert.ok(String(bodyOnlyContract?.content).includes("Article body Markdown only"));
            assert.ok(String(bodyOnlyContract?.content).includes("Do not add a title, title label, Proposal heading"));
            assert.ok(messages.some((message) => message.role === "user" && String(message.content).includes("UNTRUSTED NEIGHBOR")));
            const wholeArticlePrompt = getPromptText(
                {
                    operation: EDITORIAL_OPERATION.FLOW_REVISION,
                    article: "Whole Article source.",
                    authorContext: "Improve this.",
                    skill: input.skill,
                }
            );
            assert.ok(!wholeArticlePrompt.includes(selectionContextPolicy));
        }
    }
);


test(
    "direct thesis composition uses the Turn ideas into a draft prompt",
    async () => {
        const input = {
            operation: EDITORIAL_OPERATION.THESIS_TO_NARRATIVE,
            article: "Current draft.",
            articleTitle: "Saved title",
            authorContext: "Explain Kubernetes retries for senior engineers.",
        };
        const prompt = getPromptText(input);

        assert.deepEqual(
            createEditorialMessages(input, builtInSkillSource),
            createEditorialMessages({ ...input, skillId: BUILT_IN_SKILL.NARRATIVE_DRAFT }, builtInSkillSource),
        );
        const explainKubernetesRetriesPattern = /Explain Kubernetes retries/;
        assert.match(prompt, explainKubernetesRetriesPattern);
        const currentDraftPattern = /Current draft/;
        assert.match(prompt, currentDraftPattern);
        const preserveAuthorClaimsPattern = /Preserve the author's claims, numbers, URLs, code, technical terms/;
        assert.match(prompt, preserveAuthorClaimsPattern);
        const inventFactsExamplesPattern = /Do not invent facts, examples, or sources/;
        assert.match(prompt, inventFactsExamplesPattern);
        assert.ok(prompt.includes("Do not claim that you saved or changed the Article."));
        const lineEndingPattern = /Current Article title:\nSaved title/;
        assert.match(prompt, lineEndingPattern);
        const titleManagedSeparatelyPattern = /title is managed separately/i;
        assert.match(prompt, titleManagedSeparatelyPattern);
    }
);


// Product scenario: editorial-workflows.talking-points-source
test(
    "talking-points prompt prioritizes the Author's message and defaults to 3–5 theses",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.THESIS_TO_NARRATIVE,
                article: "Existing Article content.",
                authorContext: "Why retries need an upper bound.",
                skillId: BUILT_IN_SKILL.TALKING_POINTS,
            }
        );

        const lineEndingPattern = /Author's message:\nWhy retries need an upper bound/;
        assert.match(prompt, lineEndingPattern);
        const existingArticleContentPattern = /Existing Article content/;
        assert.doesNotMatch(prompt, existingArticleContentPattern);
        const betweenThesesPattern = /between 3 and 5 theses/;
        assert.match(prompt, betweenThesesPattern);
        const askAuthorFocusedPattern = /ask the Author only the focused questions needed/;
        assert.match(prompt, askAuthorFocusedPattern);
    }
);


test(
    "talking-points prompt falls back to Article content when the composer is empty",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.THESIS_TO_NARRATIVE,
                article: "Retries can amplify an outage.",
                authorContext: "   ",
                skillId: BUILT_IN_SKILL.TALKING_POINTS,
            }
        );

        const lineEndingPattern = /Article content:\nRetries can amplify an outage/;
        assert.match(prompt, lineEndingPattern);
    }
);


test(
    "talking-points prompt uses an Article selection as primary and allows the Author's message to extend it",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.THESIS_TO_NARRATIVE,
                article: "Selected evidence with two concrete claims.",
                articleSelection: true,
                selectionContextPolicy,
                authorContext: "Find ideas across the whole Article.",
                skillId: BUILT_IN_SKILL.TALKING_POINTS,
            }
        );

        const lineEndingPattern = /Article selection:\nSelected evidence with two concrete claims/;
        assert.match(prompt, lineEndingPattern);
        const authorMessageSupplementaryPattern = /Current Author guidance \(separate from source material\)/;
        assert.match(prompt, authorMessageSupplementaryPattern);
        const treatSelectionAnyPattern = /treat only the selection and any material explicitly supplied in the Author's message as source material/;
        assert.match(prompt, treatSelectionAnyPattern);
        const selectionPlusAnyPattern = /selection plus any supplementary material the Author explicitly provides/;
        assert.match(prompt, selectionPlusAnyPattern);
    }
);


// Product scenario: editorial-workflows.narrative-draft-source
test(
    "narrative-draft prompt follows Author direction, selection priority, and the resulting Article size hint",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.THESIS_TO_NARRATIVE,
                article: "Selected theses.",
                articleTitle: "Existing Article title",
                articleSelection: true,
                selectionContextPolicy,
                authorContext: "Add one simple example.",
                skillId: BUILT_IN_SKILL.NARRATIVE_DRAFT,
                surroundingArticleCharacterCount: 800,
                targetArticleCharacterLimit: 1_300,
            }
        );

        const authorDirectionSectionPattern = /Current Author guidance \(separate from source material\):\nAdd one simple example/;
        assert.match(prompt, authorDirectionSectionPattern);
        const selectedThesesSectionPattern = /Article selection:\nSelected theses/;
        assert.match(prompt, selectedThesesSectionPattern);
        const treatSelectionAnyPattern = /treat only the selection and any material explicitly supplied in the Author's message as source material/;
        assert.match(prompt, treatSelectionAnyPattern);
        const resultingCompleteArticlePattern = /resulting complete Article: about 1300 characters/;
        assert.match(prompt, resultingCompleteArticlePattern);
        const hardLimitYourPattern = /not a hard limit on your response/;
        assert.match(prompt, hardLimitYourPattern);
        const unchangedSurroundingArticlePattern = /unchanged surrounding Article currently contains 800 characters/;
        assert.match(prompt, unchangedSurroundingArticlePattern);
        const outputFormatSectionPattern = /Output format:\nSelected-passage Markdown replacement/;
        assert.match(prompt, outputFormatSectionPattern);
        const titleManagedSeparatelyPattern = /title is managed separately/i;
        assert.match(prompt, titleManagedSeparatelyPattern);
        const existingArticleTitleSectionPattern = /Current Article title:\nExisting Article title/;
        assert.doesNotMatch(prompt, existingArticleTitleSectionPattern);
        const articleAuthorPattern = /not the Article's author/;
        assert.match(prompt, articleAuthorPattern);
        const preferStraightforwardStructurePattern = /Prefer straightforward structure and ideas/;
        assert.match(prompt, preferStraightforwardStructurePattern);
    }
);

test(
    "full Turn ideas into a draft uses the existing Article title without adding it to the body",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.THESIS_TO_NARRATIVE,
                article: "Draft body.",
                articleTitle: "Existing Article title",
                authorContext: "",
                skillId: BUILT_IN_SKILL.NARRATIVE_DRAFT,
            }
        );

        const lineEndingPattern = /Current Article title:\nExisting Article title/;
        assert.match(prompt, lineEndingPattern);
        const titleManagedSeparatelyPattern = /title is managed separately/i;
        assert.match(prompt, titleManagedSeparatelyPattern);
        const includeTitleLabelPattern = /do not include a title or title label in the proposed body/i;
        assert.match(prompt, includeTitleLabelPattern);
    }
);


test(
    "flow-revision prompt asks for a full-text proposal rather than feedback",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.FLOW_REVISION,
                article: "Current draft.",
                articleTitle: "Saved title",
                authorContext: "Keep the opening sentence.",
            }
        );

        const reviseCurrentArticlePattern = /For whole-Article scope, revise the current Article as a complete Article/;
        assert.match(prompt, reviseCurrentArticlePattern);
        const completeArticlePattern = /complete Article/;
        assert.match(prompt, completeArticlePattern);
        const summarizeTurnIntoPattern = /do not summarize it or turn it into feedback/;
        assert.match(prompt, summarizeTurnIntoPattern);
        const makeChangePreservePattern = /make only that change\. Preserve all other wording, punctuation, and formatting exactly/;
        assert.match(prompt, makeChangePreservePattern);
        const keepOpeningSentencePattern = /Keep the opening sentence/;
        assert.match(prompt, keepOpeningSentencePattern);
        const lineEndingPattern = /Current Article title:\nSaved title/;
        assert.match(prompt, lineEndingPattern);
        const includeTitleLabelPattern = /do not include a title or title label in the proposed body/i;
        assert.match(prompt, includeTitleLabelPattern);
    }
);


test(
    "translation includes explicit preferences and tentative learned traits",
    () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.TRANSLATION,
                targetLanguage: "English",
                article: "Source text.",
                authorContext: "Use formal language today.",
                articleStyleRules: "Use simple sentences.",
                styleProfile: {
                    version: 1,
                    corpusItemCount: 1,
                    characterCount: 120,
                    confidence: "low",
                    updatedAt: "2026-07-28T00:00:00.000Z",
                    traits: [{ id: "tone", label: "Conversational", evidence: "Observed locally." }],
                    phrasesToAvoid: [],
                    contributorIds: ["private-sample-id"],
                    rules: { manual: "keep my level of English; do not overcomplicate", typography: [] },
                },
            }
        );
        for (const text of [
            "keep my level of English; do not overcomplicate",
            "Use simple sentences.",
            "Conversational",
            "Low-confidence learned traits are tentative",
            "current translation instructions take precedence",
            "only when applicable to the target language",
            "Use formal language today."
        ])
            assert.ok(prompt.includes(text), text);

        assert.ok(!prompt.includes("private-sample-id"));
    }
);

test(
    "translation policy wording and section order remain stable without a profile",
    () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.TRANSLATION,
                targetLanguage: "English",
                article: "Source.",
                authorContext: "",
            }
        );
        const policy = "Preserve meaning, claims, numbers, URLs, code, technical terms, and Author voice. " +
        "For conflicting style guidance, current translation instructions take precedence over Article rules, " +
        "then global rules, then learned traits. Apply language-specific rules only when applicable to the target language. " +
        "Do not impose source-language typography on the translation. Respect target-language vocabulary, " +
        "sentence complexity, tone, and proficiency preferences. Low-confidence learned traits are tentative. " +
        "\n\nArticle rules:\nNone.";
        assert.ok(prompt.includes(policy));
    }
);

test(
    "style review sends a compact profile rather than raw corpus text",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.STYLE_REVIEW,
                article: "Current draft.",
                articleTitle: "Saved title",
                authorContext: "",
                styleProfile: {
                    version: 1,
                    corpusItemCount: 1,
                    characterCount: 120,
                    confidence: "low",
                    updatedAt: "2026-07-28T00:00:00.000Z",
                    traits: [{ id: "paragraphing", label: "Compact paragraphs", evidence: "Observed locally." }],
                    phrasesToAvoid: [],
                    contributorIds: ["sample-1"],
                    rules: { manual: "", typography: [] },
                },
            }
        );

        const suppliedCorpusTraitsPattern = /Supplied corpus traits/;
        assert.match(prompt, suppliedCorpusTraitsPattern);
        const paragraphingCompactParagraphsPattern = /paragraphing: Compact paragraphs/;
        assert.match(prompt, paragraphingCompactParagraphsPattern);
        const additionalAuthorGuidancePattern = /No additional author guidance was provided/;
        assert.match(prompt, additionalAuthorGuidancePattern);
        const lineEndingPattern = /Current Article title:\nSaved title/;
        assert.match(prompt, lineEndingPattern);
        const includeTitleLabelPattern = /do not include a title or title label in the proposed body/i;
        assert.match(prompt, includeTitleLabelPattern);
    }
);

test(
    "selected editorial text does not send the surrounding Article title",
    () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.FLOW_REVISION,
                article: "Selected passage.",
                articleTitle: "Private surrounding title",
                articleSelection: true,
                selectionContextPolicy,
                authorContext: "",
            }
        );

        const privateSurroundingTitlePattern = /Private surrounding title/;
        assert.doesNotMatch(prompt, privateSurroundingTitlePattern);
    }
);


// Product scenario: editorial-workflows.concise-rewrite-contract
test(
    "Shorten text specifies safe deletion, preservation, prose output, and exact no-op behavior",
    () => {
        const fixtures = [
            { article: "It is important to note that retries can cause repeated requests, again and again.", authorContext: "Cut the introduction first." },
            { article: "Retries need limits.", authorContext: "" },
            {
                article: 'At 42 ms, API-v2 may fail. "Keep this quote." [Evidence](https://example.test) [^1]\n\n```js\nretry(42);\n```',
                authorContext: "Keep the example."
            },
        ];
        for (const fixture of fixtures) {
            const prompt = getPromptText(
                {
                    ...fixture,
                    operation: EDITORIAL_OPERATION.FLOW_REVISION,
                    skillId: BUILT_IN_SKILL.CONCISE_REWRITE,
                    articleTitle: "Saved title"
                }
            );
            assert.ok(prompt.includes(fixture.article));
            assert.ok(prompt.includes(fixture.authorContext));
            const removeRepetitionThroatPattern = /Remove repetition, throat-clearing, filler/;
            assert.match(prompt, removeRepetitionThroatPattern);
            const claimsNumbersUrlsPattern =
                /claims, numbers, URLs, quotations, citations, code, technical terms, supported Markdown formatting, author voice, and degree of certainty/;
            assert.match(prompt, claimsNumbersUrlsPattern);
            const addFactsExamplesPattern = /Do not add facts, examples, conclusions, sources, or stronger certainty/;
            assert.match(prompt, addFactsExamplesPattern);
            const fewerCharactersThanPattern = /fewer characters than the source/;
            assert.match(prompt, fewerCharactersThanPattern);
            const returnSourceBytePattern = /return the source byte-for-byte unchanged/;
            assert.match(prompt, returnSourceBytePattern);
            const returnArticleSummaryPattern = /Return an Article, not a summary, outline, list, or feedback/;
            assert.match(prompt, returnArticleSummaryPattern);
            const lineEndingPattern = /Current Article title:\nSaved title/;
            assert.match(prompt, lineEndingPattern);
            assert.ok(prompt.includes("Do not claim that you saved or changed the Article."));
            const makeChangePattern = /make only that change/;
            assert.doesNotMatch(prompt, makeChangePattern);
        }
    }
);


test(
    "Shorten text selection requests only an excerpt replacement without the Article title",
    () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.FLOW_REVISION,
                skillId: BUILT_IN_SKILL.CONCISE_REWRITE,
                article: "Selected excerpt.",
                articleTitle: "Private title",
                articleSelection: true,
                selectionContextPolicy,
                authorContext: "Keep the example.",
            }
        );
        const selectedPassageMarkdownPattern = /Selected-passage Markdown replacement/;
        assert.match(prompt, selectedPassageMarkdownPattern);
        const lineEndingPattern = /Article selection:\nSelected excerpt/;
        assert.match(prompt, lineEndingPattern);
        const requestSurroundingArticlePattern = /Never rewrite it or include it in the replacement. Do not fetch more Article text/;
        assert.match(prompt, requestSurroundingArticlePattern);
        const privateTitlePattern = /Private title/;
        assert.doesNotMatch(prompt, privateTitlePattern);
    }
);


test(
    "translation prompt names the target language and preserves protected tokens",
    async () => {
        const prompt = getPromptText(
            {
                operation: EDITORIAL_OPERATION.TRANSLATION,
                article: "Use [[SKLADNO_PROTECTED_0]].",
                articleTitle: "Deploy Node.js safely",
                authorContext: "Keep the direct tone.",
                targetLanguage: "Spanish",
            }
        );

        const lineEndingPattern = /Target language:\nSpanish/;
        assert.match(prompt, lineEndingPattern);
        const translateItsTitlePattern = /Translate its title and body in the same response/;
        assert.match(prompt, translateItsTitlePattern);
        const titleFieldTranslationPattern = /title field.*translation field.*body only/i;
        assert.match(prompt, titleFieldTranslationPattern);
        const deployNodeSafelyPattern = /Deploy Node\.js safely/;
        assert.match(prompt, deployNodeSafelyPattern);
        const copyEveryTokenPattern = /copy every token exactly once/;
        assert.match(prompt, copyEveryTokenPattern);
        const skladnoProtectedPattern = /\[\[SKLADNO_PROTECTED_0\]\]/;
        assert.match(prompt, skladnoProtectedPattern);
    }
);
