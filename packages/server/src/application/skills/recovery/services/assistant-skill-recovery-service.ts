import type { AssistantSkillRecoveryStatus } from "@skladno/shared";
import type { AuthorSkillService } from "../../authoring/services/author-skill-service.js";


export class AssistantSkillRecoveryService {
    constructor(
        private readonly authorSkills: Pick<AuthorSkillService, "recoveryStatus" | "retryRecovery" | "recoverIncompleteChanges"> | undefined,
        private readonly isCompleted: (requestId: string) => boolean,
    ) { }


    status(): AssistantSkillRecoveryStatus {
        return this.authorSkills?.recoveryStatus() ?? { kind: "ready" };
    }


    recover(): AssistantSkillRecoveryStatus {
        return this.authorSkills?.recoverIncompleteChanges(this.isCompleted) ?? { kind: "ready" };
    }


    retry(): AssistantSkillRecoveryStatus {
        return this.authorSkills?.retryRecovery(this.isCompleted) ?? { kind: "ready" };
    }
}
