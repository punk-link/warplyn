import type { FactCheck, SkillExecution, StyleReview } from "@skladno/shared";


export interface AssistantArtifactPolicy {
    preservesProtectedContent(source: string, replacement: string): boolean;
    requiresProposalReview(execution?: SkillExecution): boolean;
    validateProposalResult(source: string, replacement: string, execution?: SkillExecution, title?: string, outputKind?: string): void;
    scopeTypographyReview(
        source: string,
        replacement: string,
        review: StyleReview | undefined,
        scope: { kind: "article" } | { kind: "selection"; startOffset: number; endOffset: number }
    ): StyleReview | undefined;
    persistFactCheck(
        input: {
            articleId: string;
            revisionId: string;
            metadata: Readonly<Record<string, unknown>>;
            factCheck: FactCheck;
        }
    ): { artifactId: string; factCheck: FactCheck };
}
