import type { DraftConflict } from "./draft-conflict.js";
import type { DraftFailureOperation } from "./draft-failure-operation.js";
import type { DraftLifecyclePhase } from "./draft-lifecycle-phase.js";


export interface DraftLifecycleState {
    phase: DraftLifecyclePhase;
    content: string;
    baseRevisionId: string;
    draftVersion?: number;
    generation: number;
    failureOperation?: DraftFailureOperation;
    conflict?: DraftConflict;
}
