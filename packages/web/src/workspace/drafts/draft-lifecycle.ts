import type { Article } from "@skladno/shared";
import { reduceDraftLifecycle } from "./draft-lifecycle-reducer.js";
import type { DraftLifecycleSessionsAction } from "./draft-lifecycle-sessions-action.js";
import type { DraftLifecycleSessions } from "./draft-lifecycle-sessions.js";
import type { DraftLifecycleState } from "./draft-lifecycle-state.js";
import type { DraftPresentationState } from "./draft-presentation-state.js";


export function hydrateDraftLifecycle(article: Article): DraftLifecycleState {
    const draft = article.draft;
    const currentDraft = draft?.baseRevisionId === article.currentRevisionId ? draft : undefined;

    return {
        phase: currentDraft ? "checkpointed" : "clean",
        content: currentDraft?.content ?? article.currentRevision.content,
        baseRevisionId: article.currentRevisionId,
        ...(currentDraft ? { draftVersion: currentDraft.version } : {}),
        generation: 0,
    };
}


export function getDraftPresentationState(state: DraftLifecycleState): DraftPresentationState {
    if (state.phase === "clean")
        return "saved";

    if (state.phase === "dirty")
        return "unsaved";

    if (state.phase === "checkpointing" || state.phase === "promoting")
        return "saving";

    if (state.phase === "checkpointed")
        return "draft-saved";

    if (state.phase === "failed")
        return "error";

    return "conflict";
}


export function hasUncommittedDraftChanges(state: DraftLifecycleState, currentRevisionContent: string): boolean {
    return state.content !== currentRevisionContent;
}


export { reduceDraftLifecycle };


export function reduceDraftLifecycleSessions(sessions: DraftLifecycleSessions, action: DraftLifecycleSessionsAction): DraftLifecycleSessions {
    if ("sessions" in action)
        return action.sessions;

    const current = sessions[action.articleId];
    if (!current)
        return sessions;

    const next = reduceDraftLifecycle(current, action.event);
    if (next === current)
        return sessions;

    return {
        ...sessions,
        [action.articleId]: next,
    };
}


export type { DraftConflict } from "./draft-conflict.js";
export type { DraftFailureOperation } from "./draft-failure-operation.js";
export type { DraftLifecycleEvent } from "./draft-lifecycle-event.js";
export type { DraftLifecyclePhase } from "./draft-lifecycle-phase.js";
export type { DraftLifecycleSessionEvent } from "./draft-lifecycle-session-event.js";
export type { DraftLifecycleSessionsAction } from "./draft-lifecycle-sessions-action.js";
export type { DraftLifecycleSessions } from "./draft-lifecycle-sessions.js";
export type { DraftLifecycleState } from "./draft-lifecycle-state.js";
export type { DraftPresentationState } from "./draft-presentation-state.js";
