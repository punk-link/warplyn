import type { ArticleAlternativeReview, FactCheck, FactCheckClaimPreview, StyleReview, TranslationMetadata } from "@skladno/shared";

export type CapabilityEvent =
    | { type: "text_delta"; delta: string }
    | { type: "tool_status"; tool: string; status: "started" | "completed"; claims?: FactCheckClaimPreview[] }
    | { type: "fact_check_progress"; factCheck: FactCheck }
    | {
        type: "completed";
        responseId: string;
        text: string;
        continuationToken?: string;
        alternatives?: ArticleAlternativeReview;
        styleReview?: StyleReview;
        factCheck?: FactCheck;
        translation?: TranslationMetadata;
        editorialArtifactId?: string;
    };
