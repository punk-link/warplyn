import type { DraftLifecycleEvent } from "./draft-lifecycle-event.js";


export interface DraftLifecycleSessionEvent {
    articleId: string;
    event: DraftLifecycleEvent;
}
