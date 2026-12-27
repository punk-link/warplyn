


import { ArticleEditorView } from "../views/ArticleEditorView.js";


import { ProposalReviewView } from "../views/proposals/components/ProposalReviewView.js";


import type { RefObject } from "react";
import type { WorkspaceViewContent } from "./contracts/workspace-view-content.js";
import type { WorkspaceViewActions } from "./contracts/workspace-view-actions.js";
import type { WorkspaceViewNavigation } from "./contracts/workspace-view-navigation.js";


export function WorkspaceWritingPanel(
    { content, actions, navigation, editorSurface, reviewing }: {
        content: WorkspaceViewContent; actions: WorkspaceViewActions; navigation: WorkspaceViewNavigation;
        editorSurface: RefObject<HTMLDivElement>; reviewing: boolean;
    }
) {
    const { article, workspace } = content;
    const { onSelectionChange, assistantSelection } = actions;
    return <>
        <div ref={editorSurface} hidden={reviewing} className={reviewing ? "hidden" : "min-h-0 flex-1 flex flex-col"}>
            <ArticleEditorView
                articleId={article.id}
                notes={{ items: article.editorNotes ?? [], change: (editorNoteChange) => workspace.updateArticle(article.id, { editorNoteChange }) }}
                content={workspace.content}
                setContent={workspace.setContent}
                onSelectionChange={onSelectionChange}
                assistantSelection={assistantSelection}
                language={article.language} />
        </div>
        {reviewing && (
            <WorkspaceProposalReview content={content} navigation={navigation} />
        )}
    </>;
}


function WorkspaceProposalReview({ content, navigation }: { content: WorkspaceViewContent; navigation: WorkspaceViewNavigation }) {
    const { editorial, generalSettings } = content;
    const { proposalWarningsDismissed, dismissProposalWarnings, openWrite, openAssistant } = navigation;
    return <ProposalReviewView
        data={{
            review: editorial.proposalStale ? editorial.edits.effectiveReview : editorial.review,
            accepted: editorial.accepted,
            stale: editorial.proposalStale,
            decisions: editorial.decisions,
            summaries: editorial.summary.values,
            summaryState: editorial.summary.state,
            warningsDismissed: proposalWarningsDismissed,
            typography: editorial.base?.typography,
            edits: editorial.edits,
            generating: editorial.state === "streaming",
            showProposalDiffStripes: generalSettings.showProposalDiffStripes,
        }}
        actions={{
            setDecision: editorial.setDecision,
            setReplacement: editorial.edits.setReplacement,
            markAllAccepted: editorial.markAllAccepted,
            resetAllDecisions: editorial.resetAllDecisions,
            applyDecisions: editorial.applyDecisions,
            rejectAll: editorial.rejectAll,
            dismissProposal: editorial.dismissProposal,
            dismissWarnings: dismissProposalWarnings,
            openWrite,
            openAssistant,
        }}
    />;
}
