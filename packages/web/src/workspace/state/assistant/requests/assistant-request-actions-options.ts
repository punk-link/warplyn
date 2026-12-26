import type { AssistantEvent } from "@skladno/shared";
import type { IntlShape } from "react-intl";
import type { EditorialWorkspaceClient } from "../../../../application/client.js";
import type { ArticleWorkspaceState } from "../../articles/article-workspace-state.js";
import type { AssistantSelectionScope } from "../selection/assistant-selection.js";
import type { AssistantRequestStore } from "./use-assistant-request-store.js";


export interface AssistantRequestActionsOptions {
    client: EditorialWorkspaceClient;
    workspace: ArticleWorkspaceState;
    selection: AssistantSelectionScope | undefined;
    intl: IntlShape;
    store: AssistantRequestStore;
    reload: (articleId: string) => Promise<void>;
    clearStream: (articleId: string) => void;
    handleAssistantEvent: (event: AssistantEvent, articleId: string, revisionId: string, streamedId: string) => void;
}

