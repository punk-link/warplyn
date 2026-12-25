import { randomUUID } from "node:crypto";
import { APPLICATION_ERROR } from "@skladno/shared";
import { failure } from "../../../errors/application-result.js";
import { unwrapApplicationResult } from "../../../errors/unwrap-application-result.js";
import type { EditorialCapabilityCatalog } from "../catalog/editorial-capability-catalog.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { CompletionEvent } from "../../completion/completion-event.js";


export async function prepareAssistantAlternatives(
    catalog: Pick<EditorialCapabilityCatalog, "generateAlternatives">,
    request: PreparedAssistantRequest,
    type: string,
    signal: AbortSignal
): Promise<CompletionEvent> {
    if (request.scope.kind !== "article")
        return unwrapApplicationResult(failure(APPLICATION_ERROR.INVALID_REQUEST));

    const alternatives = await catalog.generateAlternatives(
        { articleId: request.articleId, baseRevisionId: request.scope.baseRevisionId },
        type,
        request.article.content,
        signal,
        request.authorMessage
    );
    signal.throwIfAborted();

    return {
        type: "completed",
        responseId: randomUUID(),
        alternatives: { ...alternatives, requestId: request.requestId },
        text: alternatives.suggestions.map((text) => `- ${text}`).join("\n\n")
    };
}
