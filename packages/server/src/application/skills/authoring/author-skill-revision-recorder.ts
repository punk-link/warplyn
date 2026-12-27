import type { AssistantSkillPackage } from "../catalog/entities/assistant-skill-package.js";
import type { AuthorSkillRevisionStore } from "./ports/author-skill-revision-store.js";
import type { AuthorSkillRevision } from "./entities/author-skill-revision.js";
import type { AuthorSkillSource } from "./ports/author-skill-source.js";


export class AuthorSkillRevisionRecorder {
    constructor(
        private readonly source: AuthorSkillSource,
        private readonly revisions: AuthorSkillRevisionStore,
    ) {}


    record(
        input: {
            skillPackage: AssistantSkillPackage;
            files: Readonly<Record<string, string>>;
            requestId?: string;
            restoredFromId?: string;
        }
    ): AuthorSkillRevision {
        if (!input.skillPackage.contentHash)
            throw new Error("invalid_skill_package");

        const latest = this.revisions.list(input.skillPackage.reference.id).at(-1);
        return this.revisions.create(
            {
                skillId: input.skillPackage.reference.id,
                contentHash: input.skillPackage.contentHash,
                files: input.files,
                ...(latest ? { parentId: latest.id } : {}),
                ...(input.restoredFromId ? { restoredFromId: input.restoredFromId } : {}),
                ...(input.requestId ? { requestId: input.requestId } : {}),
            }
        );
    }


    snapshotCurrent(skillId: string): { files: Readonly<Record<string, string>> } {
        const skillPackage = this.source.get(skillId);
        const files = this.source.readFiles(skillId);
        if (!skillPackage || !files || !skillPackage.contentHash)
            throw new Error("skill_package_conflict");

        if (!this.revisions.list(skillId).some((revision) => revision.contentHash === skillPackage.contentHash))
            this.record({ skillPackage, files });

        return { files };
    }
}
