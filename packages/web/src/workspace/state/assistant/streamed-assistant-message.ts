import { type AssistantResponseKind } from "@skladno/shared";


export interface StreamedAssistantMessage {
    id: string;
    articleId: string;
    requestId?: string;
    skillId?: string;
    blocks: readonly string[];
    createdAt: string;
    responseKind?: AssistantResponseKind;
    status: "pending" | "completed";
}
