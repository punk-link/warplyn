import { assistantSkillsPath, HTTP_METHOD } from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import { assistantSkillRecoveryPath } from "@skladno/shared";
import { writeJson } from "../../transport/json.js";
import { HTTP_STATUS } from "@skladno/shared";
import { HttpRouter } from "../../http/http-router.js";
import { listAssistantSkillsRoute } from "../assistant-route.js";


export function registerSkillRoutes(
    router: HttpRouter,
    skills: ApplicationServices["skills"],
    recovery: ApplicationServices["skillRecovery"],
) {
    router.register(
        HTTP_METHOD.GET,
        assistantSkillsPath,
        (_request, response) =>
            listAssistantSkillsRoute(response, skills),
    );
    router.register(
        HTTP_METHOD.GET,
        assistantSkillRecoveryPath,
        (_request, response) => {
            writeJson(response, HTTP_STATUS.OK, recovery.status());
        }
    );
    router.register(
        HTTP_METHOD.POST,
        assistantSkillRecoveryPath,
        (_request, response) => {
            writeJson(response, HTTP_STATUS.OK, recovery.retry());
        }
    );
}
