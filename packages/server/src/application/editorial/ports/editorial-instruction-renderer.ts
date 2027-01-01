export const editorialInstructionIds = [
    "editorial.schema-proposal",
    "editorial.schema-translation",
    "editorial.schema-title",
    "editorial.unspecified",
    "editorial.no-contextual-rules",
    "editorial.no-rules",
    "editorial.author-guidance",
    "editorial.no-author-guidance",
    "editorial.no-source",
    "editorial.no-article",
    "editorial.article-content-label",
    "editorial.article-selection-label",
    "editorial.author-message-label",
    "editorial.current-article-label",
    "editorial.guidance-authority",
    "editorial.output-contract",
    "editorial.output-selected-passage",
    "editorial.narrative-output-article",
    "editorial.replacement-output-article",
    "editorial.talking-points-user",
    "editorial.narrative-draft-user",
    "editorial.narrative-size-guidance",
    "editorial.narrative-selection-size-guidance",
    "editorial.article-title-context",
    "editorial.style-review-user",
    "editorial.translation-policy",
    "editorial.translation-typography-rules",
    "editorial.translation-global-rules",
    "editorial.translation-learned-traits",
    "editorial.translation-phrases-to-avoid",
    "editorial.translation-article-rules",
    "editorial.translation-user",
    "editorial.flow-revision-system",
    "editorial.flow-revision-user",
    "editorial.replacement-user",
] as const;


type EditorialInstructionId = typeof editorialInstructionIds[number];


export interface EditorialInstructionRenderer {
    render(
        id: EditorialInstructionId,
        variables: Record<string, string>,
    ): { text: string };
}
