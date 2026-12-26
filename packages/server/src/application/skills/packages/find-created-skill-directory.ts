import type { AssistantSkillSummary } from "@skladno/shared";

import type { AuthorSkillRevisionStore } from "../authoring/ports/author-skill-revision-store.js";
import type { AuthorSkillSource } from "../authoring/ports/author-skill-source.js";


export function findCreatedSkillDirectory(
    requestId: string,
    skills: readonly AssistantSkillSummary[],
    revisions: AuthorSkillRevisionStore,
    source: AuthorSkillSource,
): string | undefined {
    const createdSkill = skills.find((skill) => revisions.list(skill.reference.id).some((revision) => revision.requestId === requestId));
    return createdSkill ? source.directoryPath(createdSkill.reference.id) : undefined;
}
