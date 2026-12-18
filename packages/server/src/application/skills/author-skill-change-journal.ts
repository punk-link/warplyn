import type { AuthorSkillJournalEntry } from "./author-skill-journal-entry.js";
import type { PendingSkillChange } from "./pending-skill-change.js";


export type { PendingSkillChange } from "./pending-skill-change.js";


export interface AuthorSkillChangeJournal {
    begin(change: PendingSkillChange): void;
    list(): readonly AuthorSkillJournalEntry[];
    remove(requestId: string): void;
}
