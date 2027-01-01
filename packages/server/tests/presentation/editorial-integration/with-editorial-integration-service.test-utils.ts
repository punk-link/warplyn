import { mkdtempSync, rmSync } from "node:fs";
import { once } from "node:events";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { EditorialEngine as GenerationEngine } from "../../../src/application/editorial/engine/ports/editorial-engine.js";
import type { AssistantAgent } from "../../../src/application/assistant/agent/ports/assistant-agent.js";
import type { ApplicationModelResolver } from "../../../src/application/application-model-resolver.js";
import type { AssistantActionIntentVerifier } from "../../../src/application/assistant/agent/ports/assistant-action-intent-verifier.js";
import type { RevisionDescriptionGenerator } from "../../../src/application/editorial/metadata/ports/revision-description-generator.js";
import type { TelemetryObserver } from "../../../src/application/telemetry/ports/telemetry-observer.js";
import { EditorialService } from "../../../src/application/editorial/services/editorial-service.js";
import { createLocalService } from "../../../src/presentation/server.js";
import { createApplicationServices } from "../../../src/application/create-application-services.js";
import type { ApplicationServices } from "../../../src/application/application-services.js";
import { openDatabase } from "../../../src/infrastructure/persistence/index.js";
import { createLocalSkills } from "../../../src/create-local-skills.js";
import { createTestPersistence } from "../../../test-support/create-test-persistence.js";
import type { TestPersistence } from "../../../test-support/test-persistence.js";


type EditorialEngine = GenerationEngine & AssistantAgent;


export async function withService(
    engine: EditorialEngine | { editorial: GenerationEngine; assistant: AssistantAgent } | undefined,
    run: (baseUrl: string, persistence: TestPersistence, services: ApplicationServices) => Promise<void>,
    storeResponses = true,
    actionVerifier?: AssistantActionIntentVerifier,
    telemetry?: TelemetryObserver,
    revisionDescriptions?: RevisionDescriptionGenerator,
    articleTitles?: import("../../../src/application/editorial/metadata/ports/article-title-generator.js").ArticleTitleGenerator
): Promise<void> {
    const directory = mkdtempSync(join(tmpdir(), "skladno-editorial-"));
    const database = openDatabase(join(directory, "skladno.sqlite"));
    const persistence = createTestPersistence(database);
    const engines = createIntegrationModelResolver(engine, { actionVerifier, telemetry, revisionDescriptions, articleTitles });

    const config = {
        host: "127.0.0.1",
        port: 0,
        webOrigin: "http://localhost:5173",
        databasePath: "unused",
        aiModel: "gpt-5",
        aiSessionContinuationEnabled: storeResponses
    };
    const editorial = createIntegrationEditorial(persistence, engines, storeResponses, telemetry);
    const services = createIntegrationServices(directory, persistence, engines, editorial, telemetry);
    const service = createLocalService(config, editorial, services);
    service.listen(0, "127.0.0.1");
    await once(service, "listening");

    try {
        const address = service.address();
        if (!address || typeof address === "string")
            throw new Error("Test server did not expose a TCP address.");

        await run(`http://127.0.0.1:${address.port}`, persistence, services);
    } finally {
        await new Promise<void>((resolve) => service.close(() => resolve()));
        database.close();
        rmSync(directory, { recursive: true, force: true });
    }
}


function createIntegrationEditorial(
    persistence: TestPersistence,
    engines: ApplicationModelResolver,
    storeResponses: boolean,
    telemetry: TelemetryObserver | undefined,
) {
    return new EditorialService(
        {
            articles: persistence.articles,
            sessions: persistence.editorialSessions,
            styleCorpus: persistence.styleCorpus,
            artifacts: persistence.editorialArtifacts,
            factChecks: persistence.factChecks
        },
        {
            engines,
            sessionContinuationEnabled: storeResponses
        },
        telemetry,
    );
}


function createIntegrationServices(
    directory: string,
    persistence: TestPersistence,
    engines: ApplicationModelResolver,
    editorial: EditorialService,
    telemetry: TelemetryObserver | undefined,
) {
    return createApplicationServices(
        {
            stores: {
                articles: persistence.articles,
                styleCorpus: persistence.styleCorpus,
                assistant: persistence.assistant,
                artifacts: persistence.editorialArtifacts,
                engines,
                factChecks: persistence.factChecks
            },

            settings: {
                settings: persistence.settings,
                dateTimeFormat: { read: async () => ({ locale: "en" }) },
                models: { list: async () => [] },
                createConnectionId: () => "test-connection",
            },
            integration: { editorial, telemetry },
            skills: createLocalSkills(directory),
        }
    );
}


function createIntegrationModelResolver(
    engine: Parameters<typeof withService>[0],
    supporting: {
        actionVerifier?: AssistantActionIntentVerifier;
        telemetry?: TelemetryObserver;
        revisionDescriptions?: RevisionDescriptionGenerator;
        articleTitles?: import("../../../src/application/editorial/metadata/ports/article-title-generator.js").ArticleTitleGenerator;
    },
) {
    const { actionVerifier, revisionDescriptions, articleTitles } = supporting;
    const generationEngine = engine && "editorial" in engine ? engine.editorial : engine;
    const assistant = engine && "assistant" in engine ? engine.assistant : engine;
    const engines: ApplicationModelResolver = {
        resolve: () => generationEngine,
        resolveAssistant: () => assistant,
        resolveAssistantActionIntentVerifier: () => ({
            verify: async () => false,
            verifyCapability: async () => true,
            ...actionVerifier,
        }),
        resolveRevisionDescriptionGenerator: () => revisionDescriptions,
        resolveArticleTitleGenerator: () => articleTitles
    };

    return engines;
}
