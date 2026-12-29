import {
    createAssistantApplyEditPath,
    createAssistantClaimSelectionPath,
    createAssistantEditModePath,
    createAssistantCheckpointPreviewPath,
    createAssistantCheckpointRestorePath,
    createAssistantMessagesPath,
    createAssistantRequestsPath,
    createAssistantTranslationRejectionPath,
    HTTP_METHOD,
} from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import type { DiagnosticsWriter } from "../../../contracts/diagnostics-writer.js";
import { HttpRouter } from "../../http/http-router.js";
import {
    applyAssistantEditRoute,
    createAssistantRequestRoute,
    getAssistantEditModeRoute,
    listAssistantMessagesRoute,
    previewAssistantCheckpointRoute,
    rejectAssistantTranslationRoute,
    restoreAssistantCheckpointRoute,
    setAssistantEditModeRoute,
    setAssistantClaimSelectedRoute,
} from "../assistant-route.js";
import { createRoutePattern, ROUTE_PARAMETER } from "../create-route-pattern.js";
import { registerAssistantOutcomeRoutes } from "./register-assistant-outcome-routes.js";

const ASSISTANT_MESSAGES_PATH = createRoutePattern(createAssistantMessagesPath(ROUTE_PARAMETER));
const ASSISTANT_REQUESTS_PATH = createRoutePattern(createAssistantRequestsPath(ROUTE_PARAMETER));
const ASSISTANT_CLAIM_SELECTION_PATH = createRoutePattern(
    createAssistantClaimSelectionPath(ROUTE_PARAMETER, ROUTE_PARAMETER),
);
const ASSISTANT_EDIT_MODE_PATH = createRoutePattern(createAssistantEditModePath(ROUTE_PARAMETER));
const ASSISTANT_APPLY_EDIT_PATH = createRoutePattern(createAssistantApplyEditPath(ROUTE_PARAMETER, ROUTE_PARAMETER));
const ASSISTANT_TRANSLATION_REJECTION_PATH = createRoutePattern(
    createAssistantTranslationRejectionPath(ROUTE_PARAMETER, ROUTE_PARAMETER),
);
const ASSISTANT_CHECKPOINT_PREVIEW_PATH = createRoutePattern(
    createAssistantCheckpointPreviewPath(ROUTE_PARAMETER, ROUTE_PARAMETER),
);
const ASSISTANT_CHECKPOINT_RESTORE_PATH = createRoutePattern(
    createAssistantCheckpointRestorePath(ROUTE_PARAMETER, ROUTE_PARAMETER),
);


export function registerAssistantRoutes(
    router: HttpRouter,
    assistant: ApplicationServices["assistant"],
    diagnostics: DiagnosticsWriter | undefined,
) {
    router.register(
        HTTP_METHOD.GET,
        ASSISTANT_MESSAGES_PATH,
        (_request, response, parameters) =>
            listAssistantMessagesRoute(response, parameters[0]!, assistant),
    );
    registerAssistantEditRoutes(router, assistant);
    registerAssistantRequestRoutes(router, assistant, diagnostics);
    router.register(
        HTTP_METHOD.POST,
        ASSISTANT_TRANSLATION_REJECTION_PATH,
        (_request, response, parameters) =>
            rejectAssistantTranslationRoute(response, parameters[0]!, parameters[1]!, assistant),
    );
    registerAssistantCheckpointRoutes(router, assistant);
    registerAssistantOutcomeRoutes(router, assistant);
}


function registerAssistantEditRoutes(router: HttpRouter, assistant: ApplicationServices["assistant"]) {
    router.register(
        HTTP_METHOD.GET,
        ASSISTANT_EDIT_MODE_PATH,
        (_request, response, parameters) =>
            getAssistantEditModeRoute(response, parameters[0]!, assistant),
    );
    router.register(
        HTTP_METHOD.PUT,
        ASSISTANT_EDIT_MODE_PATH,
        (request, response, parameters) =>
            setAssistantEditModeRoute(request, response, parameters[0]!, assistant),
    );
    router.register(
        HTTP_METHOD.POST,
        ASSISTANT_APPLY_EDIT_PATH,
        (_request, response, parameters) =>
            applyAssistantEditRoute(response, parameters[0]!, parameters[1]!, assistant),
    );
}


function registerAssistantRequestRoutes(
    router: HttpRouter,
    assistant: ApplicationServices["assistant"],
    diagnostics: DiagnosticsWriter | undefined,
) {
    router.register(
        HTTP_METHOD.POST,
        ASSISTANT_REQUESTS_PATH,
        (request, response, parameters) =>
            createAssistantRequestRoute(request, response, parameters[0]!, assistant, diagnostics),
    );
    router.register(
        HTTP_METHOD.PUT,
        ASSISTANT_CLAIM_SELECTION_PATH,
        (request, response, parameters) =>
            setAssistantClaimSelectedRoute(request, response, parameters[0]!, parameters[1]!, assistant),
    );
}


function registerAssistantCheckpointRoutes(router: HttpRouter, assistant: ApplicationServices["assistant"]) {
    router.register(
        HTTP_METHOD.GET,
        ASSISTANT_CHECKPOINT_PREVIEW_PATH,
        (_request, response, parameters) =>
            previewAssistantCheckpointRoute(response, parameters[0]!, parameters[1]!, assistant),
    );
    router.register(
        HTTP_METHOD.POST,
        ASSISTANT_CHECKPOINT_RESTORE_PATH,
        (request, response, parameters) =>
            restoreAssistantCheckpointRoute(request, response, parameters[0]!, parameters[1]!, assistant),
    );
}
