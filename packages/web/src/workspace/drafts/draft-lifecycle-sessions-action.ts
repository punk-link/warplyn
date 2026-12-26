import type { DraftLifecycleSessionEvent } from "./draft-lifecycle-session-event.js";
import type { DraftLifecycleSessions } from "./draft-lifecycle-sessions.js";


export type DraftLifecycleSessionsAction = DraftLifecycleSessionEvent | {
    type: "replace";
    sessions: DraftLifecycleSessions;
};
