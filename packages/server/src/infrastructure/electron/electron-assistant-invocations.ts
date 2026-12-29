import {
    APPLICATION_ERROR,
    ELECTRON_APPLICATION_METHOD,
    HTTP_STATUS,
    type ElectronApplicationMethod,
} from "@skladno/shared";
import { type ApplicationServices } from "../../application/application-services.js";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";
import { readIdentifier } from "./electron-read-identifier.js";
import { type ElectronApplicationInvocation } from "./electron-application-invocation.js";


function setAssistantClaimSelected(args: readonly unknown[], services: ApplicationServices): void {
    if (
        typeof args[0] !== "string" ||
        typeof args[1] !== "string" ||
        typeof args[2] !== "string" ||
        typeof args[3] !== "boolean"
    )
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    services.assistant.setClaimSelected(args[0], args[1], args[2], args[3]);
}


function invokeSkillRecovery(
    method:
        | typeof ELECTRON_APPLICATION_METHOD.getAssistantSkillRecovery
        | typeof ELECTRON_APPLICATION_METHOD.retryAssistantSkillRecovery,
    args: readonly unknown[],
    recovery: ApplicationServices["skillRecovery"],
) {
    if (args.length !== 0)
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return method === ELECTRON_APPLICATION_METHOD.getAssistantSkillRecovery ? recovery.status() : recovery.retry();
}


function setAssistantEditMode(args: readonly unknown[], services: ApplicationServices) {
    if (args[1] !== "review" && args[1] !== "direct")
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return services.assistant.setEditMode(String(args[0]), args[1]);
}


function restoreAssistantCheckpoint(args: readonly unknown[], services: ApplicationServices) {
    const input = args[2] as { tailToken?: unknown; draftMode?: unknown };
    if (
        !input ||
        typeof input.tailToken !== "string" ||
        (input.draftMode !== undefined && input.draftMode !== "preserve" && input.draftMode !== "discard")
    )
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return services.assistant.restoreCheckpoint(String(args[0]), String(args[1]), input.tailToken, input.draftMode);
}


export const assistantInvocations = {
    [ELECTRON_APPLICATION_METHOD.getAssistantOutcomeReport]: (args, services) => {
        requireNoArguments(args);
        return services.assistant.outcomes.snapshot();
    },
    [ELECTRON_APPLICATION_METHOD.clearAssistantOutcomeReport]: (args, services) => {
        requireNoArguments(args);
        services.assistant.outcomes.clear();
    },
    [ELECTRON_APPLICATION_METHOD.listAssistantSkills]: (_args, services) => services.skills.discover(),
    [ELECTRON_APPLICATION_METHOD.getAssistantSkillRecovery]: (args, services) =>
        invokeSkillRecovery(ELECTRON_APPLICATION_METHOD.getAssistantSkillRecovery, args, services.skillRecovery),
    [ELECTRON_APPLICATION_METHOD.retryAssistantSkillRecovery]: (args, services) =>
        invokeSkillRecovery(ELECTRON_APPLICATION_METHOD.retryAssistantSkillRecovery, args, services.skillRecovery),
    [ELECTRON_APPLICATION_METHOD.listAssistantMessageHistory]: (args, services) =>
        services.assistant.listMessageHistory(readIdentifier(args[0])),
    [ELECTRON_APPLICATION_METHOD.listAssistantMessages]: (args, services) =>
        services.assistant.listMessages(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.setAssistantClaimSelected]: (args, services) =>
        setAssistantClaimSelected(args, services),
    [ELECTRON_APPLICATION_METHOD.getAssistantEditMode]: (args, services) =>
        services.assistant.getEditMode(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.setAssistantEditMode]: (args, services) => setAssistantEditMode(args, services),
    [ELECTRON_APPLICATION_METHOD.applyAssistantEdit]: (args, services) =>
        services.assistant.applyEdit(String(args[0]), String(args[1])),
    [ELECTRON_APPLICATION_METHOD.previewAssistantCheckpoint]: (args, services) =>
        services.assistant.previewCheckpoint(String(args[0]), String(args[1])),
    [ELECTRON_APPLICATION_METHOD.restoreAssistantCheckpoint]: (args, services) =>
        restoreAssistantCheckpoint(args, services),
    [ELECTRON_APPLICATION_METHOD.rejectTranslation]: (args, services) =>
        services.assistant.rejectTranslation(String(args[0]), String(args[1])),
} satisfies Partial<Record<ElectronApplicationMethod, ElectronApplicationInvocation>>;


function requireNoArguments(args: readonly unknown[]): void {
    if (args.length !== 0)
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);
}
