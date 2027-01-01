import { AssistantInstructionSource } from "../../instructions/assistant-instruction-source.js";
import { z } from "zod";
import { typographyRuleId, typographyRuleLabel, type StyleProfile, type StyleReview } from "@skladno/shared";

import { MODEL_EXECUTION_ERROR } from "../../../application/model-execution/errors/model-execution-errors.js";
import { ModelExecutionError } from "../../../application/model-execution/errors/model-execution-error.js";

export const styleReviewSchema = (instructionSource: AssistantInstructionSource) => z.object(
    {
        proposal: z.string().min(1).describe(instructionSource.render("editorial.schema-proposal", {}).text),
        findings: z.array(
            z.object(
                {
                    divergence: z.string().min(1),
                    suggestion: z.string().min(1),
                    traitIds: z.array(z.string().min(1)).min(1),
                }
            )
        ),
    }
);

export const translationSchema = (targetLanguage: string, instructionSource: AssistantInstructionSource) => z.object(
    {
        translation: z.string().min(1).describe(instructionSource.render("editorial.schema-translation", {}).text),
        title: z.string().describe(instructionSource.render("editorial.schema-title", {}).text),
        targetLanguage: z.literal(targetLanguage),
    }
);


export function mapStyleReview(value: z.infer<ReturnType<typeof styleReviewSchema>>, profile: StyleProfile, articleRules = ""): StyleReview {
    const availableTraits = new Set(
        [
            ...profile.traits.map((trait) => trait.id),
            ...profile.rules.typography.filter((rule) => rule.definition.kind === "contextual").map(typographyRuleId),
            ...profile.rules.manual.split("\n").filter(Boolean).map((_rule, index) => `global-rule-${index + 1}`),
            ...articleRules.split("\n").filter(Boolean).map((_rule, index) => `article-rule-${index + 1}`)
        ]
    );

    if (value.findings.some((finding) => finding.traitIds.some((traitId) => !availableTraits.has(traitId))))
        throw new ModelExecutionError(MODEL_EXECUTION_ERROR.INVALID_OUTPUT, MODEL_EXECUTION_ERROR.INVALID_OUTPUT);

    return {
        findings: value.findings,
        profileVersion: profile.version,
        confidence: profile.confidence,
        traitLabels: Object.fromEntries(
            [
                ...profile.traits.map((trait) => [trait.id, trait.label]),
                ...profile.rules.typography
                    .filter((rule) => rule.definition.kind === "contextual")
                    .map((rule) => [typographyRuleId(rule), typographyRuleLabel(rule)]),
                ...profile.rules.manual
                    .split("\n")
                    .filter(Boolean)
                    .map((rule, index) => [`global-rule-${index + 1}`, rule]),
                ...articleRules
                    .split("\n")
                    .filter(Boolean)
                    .map((rule, index) => [`article-rule-${index + 1}`, rule]),
            ]
        ),
        globalRules: profile.rules.manual.split("\n").filter(Boolean),
        articleRules: articleRules.split("\n").filter(Boolean),
    };
}
