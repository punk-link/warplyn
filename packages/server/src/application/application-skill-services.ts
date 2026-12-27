import type { AssistantSkillCatalog } from "./skills/catalog/assistant-skill-catalog.js";
import type { AuthorSkillService } from "./skills/authoring/services/author-skill-service.js";


export interface ApplicationSkillServices {
    catalog: AssistantSkillCatalog;
    authorSkills?: AuthorSkillService;
}
