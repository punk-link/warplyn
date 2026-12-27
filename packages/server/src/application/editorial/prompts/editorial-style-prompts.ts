import {
    APPLICATION_ERROR,
    typographyRuleId,
    typographyRuleLabel,
    type StyleProfile,
} from "@skladno/shared";
import type { ModelMessage } from "../../model-execution/contracts/model-message.js";

import { failure, success, type ApplicationResult } from "../../errors/application-result.js";
import type { EditorialInstructionRenderer } from "../ports/editorial-instruction-renderer.js";
import type { EditorialSkillGuidance } from "../contracts/editorial-skill-guidance.js";


interface EditorialStylePromptInput {
    article: string;
    articleTitle?: string;
    articleStyleRules?: string;
    authorContext: string;
    skill?: EditorialSkillGuidance;
    styleProfile?: StyleProfile;
    targetLanguage?: string;
}


export class EditorialStylePrompts {
    constructor(
        private readonly input: EditorialStylePromptInput,
        private readonly instructions: EditorialInstructionRenderer,
        private readonly articleTitleContext: string,
        private readonly authorGuidance: string,
    ) { }


    createStyleReviewPrompt(): ApplicationResult<ModelMessage[]> {
        const profile = this.input.styleProfile;
        if (!profile)
            return failure(APPLICATION_ERROR.STYLE_CORPUS_REQUIRED);

        return success(
            [
                { role: "system", content: this.input.skill?.instructions ?? "" },
                {
                    role: "user",
                    content: this.instructions.render(
                        "editorial.style-review-user",
                        {
                            articleTitleContext: this.articleTitleContext,
                            article: this.input.article,
                            confidence: profile.confidence,
                            corpusItemCount: String(profile.corpusItemCount),
                            characterCount: String(profile.characterCount),
                            typographyLanguage: profile.rules.typographyCapture?.language ?? "Unspecified",
                            traits: formatStyleTraits(profile),
                            globalRules: formatNumberedRules(profile.rules.manual, "global-rule"),
                            contextualRules: formatContextualTypographyRules(profile),
                            articleRules: formatNumberedRules(this.input.articleStyleRules ?? "", "article-rule"),
                            authorGuidance: this.authorGuidance,
                        }
                    ).text,
                },
            ]
        );
    }


    createTranslationPrompt(): ApplicationResult<ModelMessage[]> {
        const targetLanguage = this.input.targetLanguage?.trim();
        if (!targetLanguage)
            return failure(APPLICATION_ERROR.TARGET_LANGUAGE_REQUIRED);

        return success(
            [
                {
                    role: "system",
                    content: this.createTranslationInstructions(),
                },
                {
                    role: "user",
                    content: this.instructions.render(
                        "editorial.translation-user",
                        {
                            targetLanguage,
                            articleTitle: this.input.articleTitle ?? "",
                            article: this.input.article,
                            authorGuidance: this.authorGuidance,
                        }
                    ).text,
                },
            ]
        );
    }


    private createTranslationInstructions(): string {
        return [
            this.input.skill?.instructions ?? "",
            `${this.instructions.render("editorial.translation-policy", {}).text} `,
            ...this.createTranslationStyleSections(),
        ].join("\n\n");
    }


    private createTranslationStyleSections(): string[] {
        const sections: string[] = [];
        const profile = this.input.styleProfile;
        const typography = profile?.rules.typography
            .filter((rule) => rule.definition.kind === "contextual")
            .map((rule) => `${typographyRuleId(rule)}: ${typographyRuleLabel(rule)}`).join("\n");
        if (typography)
            sections.push(this.instructions.render("editorial.translation-typography-rules", { typographyRules: typography }).text);

        if (profile)
            sections.push(...this.createTranslationProfileSections(profile));

        sections.push(
            this.instructions.render(
                "editorial.translation-article-rules",
                {
                    articleRules: formatNumberedRules(this.input.articleStyleRules ?? "", "article-rule"),
                }
            ).text
        );

        return sections;
    }


    private createTranslationProfileSections(profile: StyleProfile): string[] {
        return [
            this.instructions.render(
                "editorial.translation-global-rules",
                {
                    globalRules: formatNumberedRules(profile.rules.manual, "global-rule"),
                }
            ).text,
            this.instructions.render(
                "editorial.translation-learned-traits",
                {
                    confidence: profile.confidence,
                    traits: formatStyleTraits(profile),
                }
            ).text,
            this.instructions.render(
                "editorial.translation-phrases-to-avoid",
                {
                    phrases: profile.phrasesToAvoid.join("\n"),
                }
            ).text,
        ];
    }
}


function formatContextualTypographyRules(profile: StyleProfile): string {
    return profile.rules.typography
        .filter((rule) => rule.definition.kind === "contextual")
        .map((rule) => `${typographyRuleId(rule)}: ${typographyRuleLabel(rule)}`)
        .join("\n") || "None";
}


function formatStyleTraits(profile: StyleProfile): string {
    return profile.traits
        .map((trait) => `- ${trait.id}: ${trait.label} (${trait.evidence})`)
        .join("\n");
}


function formatNumberedRules(rules: string, prefix: string): string {
    return rules.split("\n").map((rule) => rule.trim()).filter(Boolean).map((rule, index) => `- ${prefix}-${index + 1}: ${rule}`).join("\n") || "None.";
}
