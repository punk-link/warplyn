import type { AuthorSkillChange } from "../authoring/author-skill-change.js";
import type { CommittedAuthorSkillChange } from "../authoring/committed-author-skill-change.js";
import type { AuthorSkillRevision } from "../authoring/entities/author-skill-revision.js";
import type { SkillWriteResult } from "../authoring/results/skill-write-result.js";


export interface AuthorSkillManagement {
    readCurrent(skillId: string): { contentHash: string; files: Readonly<Record<string, string>> } | undefined;
    readRevision(skillId: string, revisionId: string): Readonly<Record<string, string>> | undefined;
    listRevisions(skillId: string): readonly AuthorSkillRevision[];
    validateChangeResult(change: AuthorSkillChange): SkillWriteResult<void>;
    commitChange(change: AuthorSkillChange, requestId: string): CommittedAuthorSkillChange;
    rollbackChange(change: CommittedAuthorSkillChange): void;
    finishChange(requestId: string): void;
}
