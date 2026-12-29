import { ELECTRON_APPLICATION_METHOD, type EditorialWorkspaceClient } from "@skladno/shared";
import type { ElectronApplicationInvoke } from "./ports/electron-application-invoke.js";
import type { ElectronApplicationStream } from "./ports/electron-application-stream.js";


export function createAssistantClient(
    invoke: ElectronApplicationInvoke,
    stream: ElectronApplicationStream,
    createStreamId: () => string,
): Pick<
    EditorialWorkspaceClient,
    | "rejectTranslation"
    | "listAssistantSkills"
    | "getAssistantSkillRecovery"
    | "getAssistantOutcomeReport"
    | "clearAssistantOutcomeReport"
    | "retryAssistantSkillRecovery"
    | "listAssistantMessageHistory"
    | "listAssistantMessages"
    | "getAssistantEditMode"
    | "setAssistantEditMode"
    | "applyAssistantEdit"
    | "setAssistantClaimSelected"
    | "previewAssistantCheckpoint"
    | "restoreAssistantCheckpoint"
    | "streamAssistantRequest"
> {
    return {
        rejectTranslation: (articleId, editorialArtifactId) =>
            invoke(ELECTRON_APPLICATION_METHOD.rejectTranslation, articleId, editorialArtifactId),
        listAssistantSkills: () => invoke(ELECTRON_APPLICATION_METHOD.listAssistantSkills),
        getAssistantSkillRecovery: () => invoke(ELECTRON_APPLICATION_METHOD.getAssistantSkillRecovery),
        getAssistantOutcomeReport: () => invoke(ELECTRON_APPLICATION_METHOD.getAssistantOutcomeReport),
        clearAssistantOutcomeReport: () => invoke(ELECTRON_APPLICATION_METHOD.clearAssistantOutcomeReport),
        retryAssistantSkillRecovery: () => invoke(ELECTRON_APPLICATION_METHOD.retryAssistantSkillRecovery),
        listAssistantMessageHistory: (articleId) =>
            invoke(ELECTRON_APPLICATION_METHOD.listAssistantMessageHistory, articleId),
        listAssistantMessages: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.listAssistantMessages, articleId),
        getAssistantEditMode: (articleId) => invoke(ELECTRON_APPLICATION_METHOD.getAssistantEditMode, articleId),
        setAssistantEditMode: (articleId, mode) =>
            invoke(ELECTRON_APPLICATION_METHOD.setAssistantEditMode, articleId, mode),
        applyAssistantEdit: (articleId, messageId) =>
            invoke(ELECTRON_APPLICATION_METHOD.applyAssistantEdit, articleId, messageId),
        setAssistantClaimSelected: (articleId, requestId, claim, selected) =>
            invoke(ELECTRON_APPLICATION_METHOD.setAssistantClaimSelected, articleId, requestId, claim, selected),
        previewAssistantCheckpoint: (articleId, messageId) =>
            invoke(ELECTRON_APPLICATION_METHOD.previewAssistantCheckpoint, articleId, messageId),
        restoreAssistantCheckpoint: (articleId, messageId, input) =>
            invoke(ELECTRON_APPLICATION_METHOD.restoreAssistantCheckpoint, articleId, messageId, input),
        streamAssistantRequest: (articleId, input, onEvent, signal) => {
            const streamId = createStreamId();

            return stream(
                { kind: "assistant", request: { streamId, kind: "assistant", articleId, input }, onEvent },
                signal,
            );
        },
    };
}
