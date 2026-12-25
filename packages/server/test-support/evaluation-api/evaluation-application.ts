import type { ApplicationServices } from "#server/application/application-services";
import type { ApplicationSkillServices } from "#server/application/application-skill-services";


export interface EvaluationApplication {
    services: {
        articles: Pick<ApplicationServices["articles"], "createArticle" | "getArticle" | "updateArticle">;
        assistant: Pick<ApplicationServices["assistant"], "prepare" | "stream" | "getEditMode">;
    };
    catalog: Pick<NonNullable<ApplicationServices["capabilities"]>, "read">;
    skills: { authorSkills?: Pick<NonNullable<ApplicationSkillServices["authorSkills"]>, "create"> };
}
