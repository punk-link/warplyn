import type { ArticleAlternativeReview } from "@skladno/shared";
import type { ArticleWorkspaceState } from "../article-workspace-state.js";


export function isAlternativeStale(workspace: ArticleWorkspaceState, review: ArticleAlternativeReview): boolean {
    const article = workspace.selectedArticle;
    return !article || workspace.content !== review.content || article.title !== review.title ||
        article.language !== review.language || article.currentRevisionId !== review.baseRevisionId;
}


export function reviewSuggestions(input: Pick<ArticleAlternativeReview, "kind" | "title" | "suggestions">): string[] {
    return [...new Set(input.suggestions.map((text) => text.trim()))]
        .filter((text) => text && (input.kind !== "title" || text !== input.title.trim()));
}


export async function applyArticleAlternative(current: () => ArticleWorkspaceState, review: ArticleAlternativeReview, suggestion: string) {
    const workspace = current();
    const article = workspace.selectedArticle;
    if (!article || isAlternativeStale(workspace, review) || !reviewSuggestions(review).includes(suggestion))
        throw new Error("Article changed");

    if (review.kind === "title") {
        await workspace.updateArticle(article.id, { title: suggestion });
        return;
    }

    const saved = await workspace.save();
    const contentBeforeUse = await current().getArticleContent(article);
    if (!saved || contentBeforeUse !== review.content || current().selectedArticle?.id !== article.id)
        throw new Error("Article changed");

    const content = review.kind === "opening" ? replaceOpening(review.content, suggestion) : `${review.content.trimEnd()}\n\n${suggestion}`;
    current().setContent(content);
    if (!await current().save())
        throw new Error("Save failed");
}


function replaceOpening(content: string, suggestion: string): string {
    const paragraphPattern = /\S[\s\S]*?(?=\r?\n\s*\r?\n|$)/g;
    const structuralPattern = /^(?:#{1,6}\s|```|~~~|>|[-*+]\s|\d+[.)]\s|\|)/;
    const match = [...content.matchAll(paragraphPattern)][0];
    if (match && !structuralPattern.test(match[0]))
        return content.slice(0, match.index) + suggestion + content.slice(match.index + match[0].length);

    return `${suggestion}\n\n${content}`;
}
