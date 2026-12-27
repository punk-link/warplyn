export interface AssistantConversationRequest {
    message: string;
    article: string;
    selectionContext?: import("../assistant-selection-context.js").AssistantSelectionContext;
    scope: "article" | "selection";
    history: { role: "author" | "assistant"; content: string }[];
}
