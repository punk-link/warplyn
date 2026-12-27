import type { AuthorSkillChange } from "./author-skill-change.js";
import type { AuthorSkillRevisionStore } from "./ports/author-skill-revision-store.js";
import { AuthorSkillRecoveryManager } from "../recovery/author-skill-recovery-manager.js";
import type { AuthorSkillSource } from "./ports/author-skill-source.js";
import { withNextSkillVersion, withSkillVersionAfterHistory } from "./author-skill-versioning.js";
import { success } from "../../errors/application-result.js";
import { skillWriteFailure, type SkillWriteResult } from "./results/skill-write-result.js";


export class AuthorSkillChangeValidator {
    constructor(
        private readonly source: AuthorSkillSource,
        private readonly revisions: AuthorSkillRevisionStore,
        private readonly recovery: AuthorSkillRecoveryManager,
    ) { }


    readCurrent(skillId: string): { contentHash: string; files: Readonly<Record<string, string>> } | undefined {
        if (!this.recovery.available(skillId))
            return undefined;

        const skillPackage = this.source.get(skillId);
        const files = this.source.readFiles(skillId);

        return skillPackage?.contentHash && files ? { contentHash: skillPackage.contentHash, files } : undefined;
    }


    validate(change: AuthorSkillChange): SkillWriteResult<void> {
        if (!this.recovery.available(change.skillId))
            return skillWriteFailure("skill_recovery_required");

        if (change.kind === "create")
            return this.source.validateInstallResult({ directory: change.skillId, files: { "SKILL.md": change.skillMarkdown } });

        const current = this.readCurrent(change.skillId);
        if (current ? current.contentHash !== change.expectedHash : change.kind !== "restore" || change.expectedHash !== "")
            return skillWriteFailure("skill_package_conflict");

        return this.validateExistingChange(change, current);
    }


    private validateExistingChange(
        change: Exclude<AuthorSkillChange, { kind: "create" }>,
        current: ReturnType<AuthorSkillChangeValidator["readCurrent"]>,
    ): SkillWriteResult<void> {
        if (change.kind === "delete")
            return success(undefined);

        if (change.kind === "update") {
            if (!current)
                return skillWriteFailure("skill_package_conflict");

            return this.source.validateReplaceResult(
                {
                    directory: change.skillId,
                    expectedHash: change.expectedHash,
                    files: withNextSkillVersion(this.source, change.skillId, { ...current.files, "SKILL.md": change.skillMarkdown })
                }
            );
        }

        return this.validateRestore(change, current);
    }


    private validateRestore(
        change: Extract<AuthorSkillChange, { kind: "restore" }>,
        current: ReturnType<AuthorSkillChangeValidator["readCurrent"]>,
    ): SkillWriteResult<void> {
        const files = this.revisions.readFiles({ skillId: change.skillId, revisionId: change.revisionId });
        if (!files)
            return skillWriteFailure("skill_revision_not_found");

        const replacement = current
            ? withNextSkillVersion(this.source, change.skillId, files)
            : withSkillVersionAfterHistory(this.revisions, change.skillId, files);
        if (current)
            return this.source.validateReplaceResult({ directory: change.skillId, expectedHash: change.expectedHash, files: replacement });
        else
            return this.source.validateInstallResult({ directory: change.skillId, files: replacement });
    }
}
