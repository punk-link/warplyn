import type { AssistantSkillCatalog } from "./skills/assistant-skill-catalog.js";
import type { AuthorSkillService } from "./skills/author-skill-service.js";


export interface ApplicationSkillServices {
    catalog: AssistantSkillCatalog;
    authorSkills?: AuthorSkillService;
}
