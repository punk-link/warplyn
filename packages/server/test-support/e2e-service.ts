import { E2eFixtureEngine } from "./e2e-fixtures/e2e-fixture-engine.js";
import { AssistantSkillCatalog } from "../src/application/skills/catalog/assistant-skill-catalog.js";
import { builtInSkillSource } from "../src/infrastructure/skills/built-in/built-in-skill-source.js";
import { randomUUID } from "node:crypto";

import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";


import { createApplicationServices } from "../src/application/create-application-services.js";
import { EditorialService } from "../src/application/editorial/services/editorial-service.js";


import type { ApplicationModelResolver } from "../src/application/application-model-resolver.js";
import type { AssistantActionIntentVerifier } from "../src/application/assistant/agent/ports/assistant-action-intent-verifier.js";


import { loadServerConfig } from "../src/infrastructure/configuration/config.js";
import {
    ArticlesRepository,
    AssistantRepository,
    EditorialArtifactsRepository,
    EditorialSessionsRepository,
    FactChecksRepository,
    SettingsRepository,
    StyleCorpusRepository,
    openDatabase,
} from "../src/infrastructure/persistence/index.js";
import { listenForLocalService } from "../src/infrastructure/lifecycle/service-lifecycle.js";
import { createLocalService } from "../src/presentation/server.js";


const isolatedE2eDataDirectory = mkdtempSync(join(tmpdir(), "warplyn-e2e-service-"));
const config = loadServerConfig({ ...process.env, WARPLYN_DATA_DIR: isolatedE2eDataDirectory });
const database = openDatabase(config.databasePath);
const articles = new ArticlesRepository(database);
const artifacts = new EditorialArtifactsRepository(database);
const factChecks = new FactChecksRepository(database);
const settings = new SettingsRepository(database);
const sessions = new EditorialSessionsRepository(database, (articleId) => Boolean(articles.getArticle(articleId)));
const styleCorpus = new StyleCorpusRepository(database);
const assistant = new AssistantRepository(database);
const editVerifier: AssistantActionIntentVerifier = {
    verifyCapability: async () => true,
    verify: async (message) => message === "E2E edit and apply" || message === "Change ё to е",
    verifyReplacement: async (message) => message.startsWith("E2E edit"),
};
const fixtureEngine = new E2eFixtureEngine();
const engines: ApplicationModelResolver = {
    resolve: () => fixtureEngine,
    resolveAssistant: () => fixtureEngine,
    resolveAssistantActionIntentVerifier: () => editVerifier,
    resolveArticleTitleGenerator: () => ({
        alternatives: async () => ["A grounded alternative", "Another opening", "An invitation to discuss"],
        generate: async (content) => {
            if (content.includes("Delayed title generation"))
                await new Promise((resolve) => setTimeout(resolve, 5000));

            if (content.includes("Title generation unavailable"))
                throw new Error("Fixture title generation failed");

            return "Community gardens";
        }
    }),
};

assistant.seedGreetings();
const editorial = new EditorialService(
    { articles, sessions, styleCorpus, artifacts, factChecks },
    { engines, sessionContinuationEnabled: false },
);
const services = createApplicationServices(
    {
        skills: { catalog: new AssistantSkillCatalog([builtInSkillSource]) },
        stores: { articles, styleCorpus, assistant, artifacts, engines, factChecks },
        settings: {
            settings,
            dateTimeFormat: { read: async () => ({ locale: "en" }) },
            models: { list: async () => [] },
            createConnectionId: randomUUID,
        },
        integration: { editorial },
    }
);
const service = createLocalService(config, editorial, services);

void listenForLocalService(service, config.port, config.host);


function shutdown(): void {
    service.close(
        () => {
            database.close();
            rmSync(isolatedE2eDataDirectory, { recursive: true, force: true });
        }
    );
}


process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
