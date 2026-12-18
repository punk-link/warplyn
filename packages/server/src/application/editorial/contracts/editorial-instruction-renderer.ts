export const editorialInstructionIds = [
    "editorial.output-contract",
    "editorial.output-selected-passage",
    "editorial.narrative-output-article",
    "editorial.replacement-output-article",
    "editorial.talking-points-user",
    "editorial.talking-points-author-guidance",
    "editorial.narrative-draft-user",
    "editorial.narrative-author-direction",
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


export type EditorialInstructionId = typeof editorialInstructionIds[number];


export interface EditorialInstructionRenderer {
    render(
        id: EditorialInstructionId,
        variables: Record<string, string>,
    ): { text: string };
}
