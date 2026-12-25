import type { PendingSkillChange } from "./pending-skill-change.js";


export type AuthorSkillJournalEntry =
    | { kind: "pending"; change: PendingSkillChange }
    | { kind: "unreadable" };
