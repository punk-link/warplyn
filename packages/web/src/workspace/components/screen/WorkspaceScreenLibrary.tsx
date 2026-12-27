


import { useIntl } from "react-intl";


import { useNotifications } from "../../../notifications/NotificationProvider.js";


import { notifyTitleGeneration } from "../../state/articles/attention/article-title-notification.js";


import { ArticleLibraryPanel } from "../library/ArticleLibraryPanel.js";


import type { WorkspaceScreenContent } from "./contracts/workspace-screen-content.js";
import type { WorkspaceScreenActions } from "./contracts/workspace-screen-actions.js";
import type { WorkspaceScreenEnvironment } from "./contracts/workspace-screen-environment.js";


export function WorkspaceScreenLibrary(
    {
        content,
        actions,
        environment,
        responsiveCollapsed,
        setCollapsed,
    }: {
        content: WorkspaceScreenContent;
        actions: WorkspaceScreenActions;
        environment: WorkspaceScreenEnvironment;
        responsiveCollapsed?: boolean;
        setCollapsed?: (collapsed: boolean) => void;
    }
) {
    const { layout, workspace, articleFiles } = content;
    const { createBlank, openStyleProfile, openSettings } = actions;
    const { dispatcher, shortcutOverrides } = environment;


    const { notify, notifyError } = useNotifications();
    const intl = useIntl();


    return <ArticleLibraryPanel
        responsiveCollapsed={responsiveCollapsed}
        files={articleFiles}
        data={{
            attention: content.attention,
            articles: workspace.articles,
            selectedArticleId: workspace.selectedArticleId,
            collapsed: layout.libraryCollapsed,
            language: workspace.selectedArticle?.language
        }}
        navigation={{
            selectArticle: workspace.selectArticle,
            setCollapsed: setCollapsed ?? layout.setLibraryCollapsed,
            createBlank,
            openStyleProfile,
            openSettings,
            dispatcher,
            shortcutOverrides
        }}
        mutations={{
            regenerateTitle: async (articleId) => {
                const article = await workspace.regenerateTitle(articleId);
                notifyTitleGeneration(article.titleGeneration, intl, notify);
            },
            clearNotification: actions.clearNotification,
            remove: workspace.remove,
            setArchived: workspace.setArchived,
            setPinned: workspace.setPinned,
            reorderPinned: workspace.reorderPinned,
            notifyError
        }} />;
}
