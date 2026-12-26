import type { DraftConflict } from "./draft-conflict.js";
import type { DraftFailureOperation } from "./draft-failure-operation.js";


export type DraftLifecycleEvent =
    | {
        type: "hydrate";
        content: string;
        baseRevisionId: string;
        draftVersion?: number;
    }
    | {
        type: "edit";
        content: string;
    }
    | {
        type: "checkpoint-started";
        generation: number;
    }
    | {
        type: "checkpointed";
        generation: number;
        draftVersion: number;
    }
    | {
        type: "checkpoint-discarded";
        generation: number;
    }
    | {
        type: "failed";
        operation: DraftFailureOperation;
        generation: number;
    }
    | {
        type: "conflicted";
        conflict: DraftConflict;
    }
    | {
        type: "promotion-started";
    }
    | {
        type: "promoted";
        revisionId: string;
        content: string;
    }
    | {
        type: "keep-local";
        baseRevisionId: string;
        draftVersion?: number;
    }
    | {
        type: "use-retained-draft";
        content: string;
        baseRevisionId: string;
        draftVersion: number;
    }
    | {
        type: "use-current-revision";
        content: string;
        revisionId: string;
    };
