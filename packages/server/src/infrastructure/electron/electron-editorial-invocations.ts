import {
    APPLICATION_ERROR,
    ELECTRON_APPLICATION_METHOD,
    HTTP_STATUS,
    type ElectronApplicationMethod,
} from "@skladno/shared";
import { type ApplicationServices } from "../../application/application-services.js";
import { ApplicationServiceError } from "../../application/errors/application-service-error.js";
import { readIdentifier } from "./electron-read-identifier.js";
import { readSingleArgument } from "./electron-read-single-argument.js";
import { type ElectronApplicationInvocation } from "./electron-application-invocation.js";


function resolveFactCheckFinding(args: readonly unknown[], services: ApplicationServices) {
    if (!isFactCheckResolution(args[2]))
        throw new ApplicationServiceError(APPLICATION_ERROR.INVALID_REQUEST, HTTP_STATUS.BAD_REQUEST);

    return services.factChecks.resolve(String(args[1]), args[2]);
}


function isFactCheckResolution(
    value: unknown,
): value is NonNullable<import("@skladno/shared").FactCheckFinding["resolution"]> {
    return value === "accepted_as_written" || value === "evidence_accepted";
}


export const editorialInvocations = {
    [ELECTRON_APPLICATION_METHOD.getArticleTypography]: (args, services) =>
        services.styleCorpus.getArticleTypography(readIdentifier(readSingleArgument(args))),
    [ELECTRON_APPLICATION_METHOD.getArticleStyleRules]: (args, services) =>
        services.styleCorpus.getArticleRules(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.setArticleStyleRules]: (args, services) =>
        services.styleCorpus.setArticleRules(String(args[0]), String(args[1])),
    [ELECTRON_APPLICATION_METHOD.addArticleRevisionStyleCorpusItem]: (args, services) =>
        services.styleCorpus.addArticleRevision(String(args[0]), String(args[1])),
    [ELECTRON_APPLICATION_METHOD.listFactChecks]: (args, services) => services.factChecks.list(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.resolveFactCheckFinding]: (args, services) => resolveFactCheckFinding(args, services),
    [ELECTRON_APPLICATION_METHOD.getStyleCorpus]: (_args, services) => services.styleCorpus.get(),
    [ELECTRON_APPLICATION_METHOD.addStyleCorpusItem]: (args, services) =>
        services.styleCorpus.add(
            args[0] as import("@skladno/shared").CreateStyleCorpusItemInput,
            new AbortController().signal,
        ),
    [ELECTRON_APPLICATION_METHOD.setStyleCorpusItemIncluded]: (args, services) =>
        services.styleCorpus.setIncluded(String(args[0]), Boolean(args[1])),
    [ELECTRON_APPLICATION_METHOD.setStyleCorpusRules]: (args, services) =>
        services.styleCorpus.setRules(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.rebuildStyleCorpus]: (_args, services) => services.styleCorpus.rebuild(),
    [ELECTRON_APPLICATION_METHOD.removeStyleCorpusItem]: (args, services) =>
        services.styleCorpus.remove(String(args[0])),
    [ELECTRON_APPLICATION_METHOD.setTypographyRules]: (args, services) =>
        services.styleCorpus.setTypographyRules(readSingleArgument(args)),
    [ELECTRON_APPLICATION_METHOD.setTypographyConfiguration]: (args, services) =>
        services.styleCorpus.setTypographyConfiguration(readSingleArgument(args)),
    [ELECTRON_APPLICATION_METHOD.getTypographyReview]: (args, services) =>
        services.styleCorpus.getTypographyReview(readIdentifier(readSingleArgument(args))),
} satisfies Partial<Record<ElectronApplicationMethod, ElectronApplicationInvocation>>;
