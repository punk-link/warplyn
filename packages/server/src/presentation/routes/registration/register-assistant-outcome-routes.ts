import { assistantOutcomeReportPath, HTTP_METHOD, HTTP_STATUS } from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import type { HttpRouter } from "../../http/http-router.js";
import { writeJson } from "../../transport/json.js";


export function registerAssistantOutcomeRoutes(router: HttpRouter, assistant: ApplicationServices["assistant"]): void {
    router.register(
        HTTP_METHOD.GET,
        assistantOutcomeReportPath,
        (_request, response) => {
            response.setHeader("cache-control", "no-store");
            writeJson(response, HTTP_STATUS.OK, assistant.outcomes.snapshot());
        }
    );

    router.register(
        HTTP_METHOD.DELETE,
        assistantOutcomeReportPath,
        (_request, response) => {
            assistant.outcomes.clear();
            response.writeHead(HTTP_STATUS.NO_CONTENT);
            response.end();
        }
    );
}
