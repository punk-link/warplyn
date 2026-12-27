import { articleInvocations } from "./electron-article-invocations.js";
import { healthInvocations } from "./electron-health-invocations.js";
import { settingsInvocations } from "./electron-settings-invocations.js";
import { assistantInvocations } from "./electron-assistant-invocations.js";
import { editorialInvocations } from "./electron-editorial-invocations.js";
import type { ElectronApplicationInvocation } from "./electron-application-invocation.js";
import {
    APPLICATION_ERROR, HTTP_STATUS, isElectronApplicationMethod,
    type ElectronApplicationMethod, type ElectronInvokeRequest, type ElectronInvokeResult, type ElectronIpcError, type InterfaceLocale,
} from "@skladno/shared";

import type { ApplicationServices } from "../../application/application-services.js";
import { ArticleDraftConflictError } from "../../application/articles/errors/article-draft-conflict-error.js";
import { ArticleRevisionConflictError } from "../../application/articles/errors/article-revision-conflict-error.js";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";


function createErrorPayload(error: unknown): ElectronIpcError {
    if (error instanceof ArticleRevisionConflictError)
        return { code: APPLICATION_ERROR.REVISION_CONFLICT, status: HTTP_STATUS.CONFLICT, article: error.article };

    if (error instanceof ArticleDraftConflictError)
        return { code: APPLICATION_ERROR.DRAFT_CONFLICT, status: HTTP_STATUS.CONFLICT, article: error.article, ...(error.draft ? { draft: error.draft } : {}) };

    if (error instanceof ApplicationServiceError)
        return { code: error.code, status: error.status, ...(error.parameters ? { parameters: error.parameters } : {}) };

    return { code: APPLICATION_ERROR.EDITORIAL_REQUEST_FAILED, status: HTTP_STATUS.INTERNAL_SERVER_ERROR };
}


function isValidInvokeRequest(value: unknown): value is ElectronInvokeRequest {
    if (!value || typeof value !== "object")
        return false;

    const candidate = value as { method?: unknown; args?: unknown };
    return isElectronApplicationMethod(candidate.method) && Array.isArray(candidate.args);
}


export async function invokeElectronApplication(
    request: unknown,
    services: ApplicationServices,
    now: () => string,
    onInterfaceLocaleChanged?: (locale: InterfaceLocale) => void,
): Promise<ElectronInvokeResult> {
    if (!isValidInvokeRequest(request))
        return { ok: false, error: { code: APPLICATION_ERROR.INVALID_REQUEST, status: HTTP_STATUS.BAD_REQUEST } };

    try {
        const value = await applicationInvocations[request.method](request.args, services, now, onInterfaceLocaleChanged);
        return { ok: true, value } as ElectronInvokeResult;
    } catch (error) {
        return { ok: false, error: createErrorPayload(error) };
    }
}


const applicationInvocations: Record<ElectronApplicationMethod, ElectronApplicationInvocation> = {
    ...articleInvocations,
    ...healthInvocations,
    ...settingsInvocations,
    ...assistantInvocations,
    ...editorialInvocations,
};
