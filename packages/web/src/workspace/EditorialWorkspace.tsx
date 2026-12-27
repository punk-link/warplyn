import { ArticleFileDialogs } from "./article-files/components/ArticleFileDialogs.js";
import { AssistantAlternativesProvider } from "./components/alternatives/AssistantAlternativesProvider.js";
import { DraftConflictDialog } from "./components/recovery/DraftConflictDialog.js";
import { RestoreRevisionDialog } from "./components/recovery/RestoreRevisionDialog.js";
import { WorkspaceScreen } from "./components/WorkspaceScreen.js";
import { ArticleResponseSeenContext } from "./state/articles/attention/article-response-seen-context.js";
import type { useEditorialWorkspace } from "./state/editorial/hooks/use-editorial-workspace.js";


export function EditorialWorkspace({ model }: { model: ReturnType<typeof useEditorialWorkspace> }) {
    const { content, actions, environment, selection, markResponseSeen } = model;
    const { workspace, revisions, articleFiles } = content;
    return <AssistantAlternativesProvider reviews={content.alternatives} workspace={workspace}><ArticleResponseSeenContext.Provider value={markResponseSeen}>
        <WorkspaceScreen
            content={content}
            actions={actions}
            environment={{
                ...environment,
                overlays: <>
                    <ArticleFileDialogs state={articleFiles.dialogs} />
                    <RestoreRevisionDialog
                        candidate={revisions.candidate}
                        hasUncommittedChanges={workspace.hasUncommittedChanges}
                        close={() => revisions.setCandidate(undefined)}
                        restore={revisions.restore} />
                    <DraftConflictDialog
                        conflict={workspace.conflict}
                        open={Boolean(workspace.comparisonArticleId)}
                        close={workspace.closeComparison}
                        resolve={workspace.resolveConflict} />
                </>
            }}
            selection={selection} />
    </ArticleResponseSeenContext.Provider>
    </AssistantAlternativesProvider>;
}
