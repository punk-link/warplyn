import { HTTP_METHOD, styleCorpusPath } from "@skladno/shared";
import type { ApplicationServices } from "../../../application/application-services.js";
import { styleCorpusTypographyPath } from "@skladno/shared";
import { readJson, writeJson } from "../../transport/json.js";
import { HTTP_STATUS } from "@skladno/shared";
import { updateTypographyRulesRoute } from "../style-corpus-route.js";
import { HttpRouter } from "../../http/http-router.js";


export function registerTypographyRoutes(router: HttpRouter, styleCorpus: ApplicationServices["styleCorpus"]) {
    router.register(
        HTTP_METHOD.PUT,
        styleCorpusTypographyPath,
        (request, response) =>
            updateTypographyRulesRoute(request, response, styleCorpus),
    );
    router.register(
        HTTP_METHOD.PUT,
        `${styleCorpusPath}/typography-configuration`,
        async (request, response) => {
            writeJson(response, HTTP_STATUS.OK, styleCorpus.setTypographyConfiguration(await readJson(request)));
        }
    );
    const articleTypographyPath = /^\/api\/articles\/([^/]+)\/typography$/;
    router.register(
        HTTP_METHOD.GET,
        articleTypographyPath,
        (_request, response, parameters) => {
            writeJson(response, HTTP_STATUS.OK, styleCorpus.getArticleTypography(parameters[0]!) ?? null);
        }
    );
}
