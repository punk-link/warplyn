import type { EditorialServiceStores } from "../composition/editorial-service-stores.js";
import type { EditorialStreamContext } from "./editorial-stream-context.js";
import { ModelExecutionError } from "../../model-execution/errors/model-execution-error.js";
import { MODEL_EXECUTION_ERROR } from "../../model-execution/errors/model-execution-errors.js";


export function clearExpiredEditorialSession(
    sessions: EditorialServiceStores["sessions"],
    articleId: string,
    context: EditorialStreamContext | undefined,
    error: unknown,
): void {
    if (!(error instanceof ModelExecutionError) || error.code !== MODEL_EXECUTION_ERROR.SESSION_EXPIRED)
        return;

    const continuation = context?.continuation;
    const session = sessions.getEditorialSession(articleId);
    if (!session || !continuation?.previousResponseId || !continuation.scope)
        return;

    const scope = continuation.scope;
    if (session.continuationToken === continuation.previousResponseId && session.connectionId === scope.connectionId &&
        session.provider === scope.provider && session.model === scope.model)
        sessions.removeEditorialSession(articleId);
}
