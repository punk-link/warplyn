import { randomUUID } from "node:crypto";
import type { TelemetryCaptureSource } from "@skladno/shared";
import { createApplicationServices } from "#server/application/create-application-services";
import type { ApplicationModelResolver } from "#server/application/application-model-resolver";
import { EditorialService } from "#server/application/editorial/services/editorial-service";
import { createLocalSkills } from "#server/create-local-skills";
import { ApplicationServiceError } from "#server/application/errors/application-service-error";
import type { EvaluationPersistence } from "./evaluation-persistence.js";
import type { EvaluationApplication } from "./evaluation-application.js";
import { getEvaluationStores } from "./persistence-stores.js";

export type { EvaluationApplication } from "./evaluation-application.js";
export type { ReadCapability } from "#server/application/assistant/capabilities/definitions/read-capability";
export type { EditorialCapabilityContext } from "#server/application/assistant/capabilities/definitions/editorial-capability-context";


export function createEvaluationApplication(
    directory: string,
    persistence: EvaluationPersistence,
    engines: ApplicationModelResolver,
    options: {
        locale: string;
        telemetry?: TelemetryCaptureSource;
        configureSkills?: (skills: EvaluationApplication["skills"]) => void;
    }
): EvaluationApplication {
    const stores = getEvaluationStores(persistence);
    const skills = createLocalSkills(directory);
    options.configureSkills?.(skills);
    const editorial = new EditorialService(
        {
            articles: stores.articles,
            sessions: stores.editorialSessions,
            styleCorpus: stores.styleCorpus,
            artifacts: stores.editorialArtifacts,
            factChecks: stores.factChecks,
        },
        { engines, sessionContinuationEnabled: false }
    );
    const services = createApplicationServices(
        {
            stores: {
                articles: stores.articles,
                styleCorpus: stores.styleCorpus,
                assistant: stores.assistant,
                artifacts: stores.editorialArtifacts,
                engines,
                factChecks: stores.factChecks,
            },
            settings: {
                settings: stores.settings,
                dateTimeFormat: { read: async () => ({ locale: options.locale }) },
                models: { list: async () => [] },
                createConnectionId: randomUUID,
            },
            skills,
            integration: { editorial, telemetry: options.telemetry },
        }
    );
    if (!services.capabilities)
        throw new Error("Evaluation requires the production capability catalog.");

    return { services, catalog: services.capabilities, skills };
}


export function createEvaluationApplicationError(...parameters: ConstructorParameters<typeof ApplicationServiceError>): Error {
    return new ApplicationServiceError(...parameters);
}
