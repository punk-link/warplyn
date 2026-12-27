import { randomUUID } from "node:crypto";
import { dirname } from "node:path";
import type { DatabaseSync } from "node:sqlite";
import { createApplicationServices } from "./application/create-application-services.js";
import type { ApplicationServices } from "./application/application-services.js";
import type { CreateApplicationServicesOptions } from "./application/create-application-services-options.js";
import { EditorialService } from "./application/editorial/services/editorial-service.js";
import { loadServerConfig } from "./infrastructure/configuration/config.js";
import type { ServerConfig } from "./contracts/server-config.js";
import { readSystemDateTimeFormat } from "./infrastructure/configuration/system-date-time-format.js";
import { AiConnectionModelDiscoveryService } from "./infrastructure/editorial/services/ai-connection-model-discovery-service.js";
import { ConfiguredModelResolver } from "./infrastructure/composition/configured-model-resolver.js";
import { SqliteBackupSnapshotCreator } from "./infrastructure/persistence/backups/sqlite-backup-snapshot-creator.js";
import { WindowsCredentialStore } from "./infrastructure/configuration/credentials/windows-credential-store.js";
import { LinuxCredentialStore } from "./infrastructure/configuration/credentials/linux-credential-store.js";
import { createLocalSkills } from "./create-local-skills.js";
import { AssistantSkillRecoveryService } from "./application/skills/contracts/index.js";
import type { CredentialStore } from "./application/settings/connections/ports/credential-store.js";
import { ArticlesRepository, AssistantRepository, EditorialArtifactsRepository, EditorialSessionsRepository, FactChecksRepository, SettingsRepository, StyleCorpusRepository, openDatabase } from "./infrastructure/persistence/index.js";
import type { TelemetryObserver } from "./application/telemetry/ports/telemetry-observer.js";


export interface LocalApplication {
    services: ApplicationServices;
    editorial: EditorialService;
    database: DatabaseSync;
}


function createCredentialStore(): CredentialStore | undefined {
    if (process.platform === "win32")
        return new WindowsCredentialStore();

    if (process.platform === "linux")
        return new LinuxCredentialStore();

    return undefined;
}


export function createLocalApplication(
    config: ServerConfig = loadServerConfig(),
    telemetry?: TelemetryObserver,
    skillPackages?: { builtInRoot?: string },
): LocalApplication {
    const database = openDatabase(config.databasePath);
    const articles = new ArticlesRepository(database);
    const editorialArtifacts = new EditorialArtifactsRepository(database);
    const factChecks = new FactChecksRepository(database);
    const settings = new SettingsRepository(database);
    const editorialSessions = new EditorialSessionsRepository(database, (articleId) => Boolean(articles.getArticle(articleId)));
    const styleCorpus = new StyleCorpusRepository(database);
    const assistant = new AssistantRepository(database);
    const credentialStore = createCredentialStore();
    const modelDiscovery = new AiConnectionModelDiscoveryService();
    const engines = new ConfiguredModelResolver(config, settings, credentialStore, telemetry);

    assistant.seedGreetings();

    const skills = createRecoveredLocalSkills(config.databasePath, skillPackages?.builtInRoot, assistant);

    const editorial = new EditorialService(
        { articles, sessions: editorialSessions, styleCorpus, artifacts: editorialArtifacts, factChecks },
        { engines, sessionContinuationEnabled: config.aiSessionContinuationEnabled },
        telemetry,
    );

    return {
        services: createApplicationServices(
            {
                stores: {
                    articles,
                    styleCorpus,
                    assistant,
                    artifacts: editorialArtifacts,
                    engines,
                    factChecks,
                },
                settings: createSettingsDependencies(database, settings, credentialStore, modelDiscovery),
                integration: { editorial, telemetry },
                skills,
            }
        ),
        editorial,
        database,
    };
}


function createRecoveredLocalSkills(databasePath: string, builtInRoot: string | undefined, assistant: AssistantRepository) {
    const skills = createLocalSkills(dirname(databasePath), builtInRoot);
    new AssistantSkillRecoveryService(
        skills.authorSkills,
        (requestId) => assistant.getRequest(requestId)?.status === "completed"
    ).recover();
    return skills;
}


function createSettingsDependencies(
    database: DatabaseSync,
    settings: SettingsRepository,
    credentialStore: CredentialStore | undefined,
    modelDiscovery: AiConnectionModelDiscoveryService,
): CreateApplicationServicesOptions["settings"] {
    return {
        settings,
        dateTimeFormat: { read: readSystemDateTimeFormat },
        models: {
            list: (connection, apiKey) => modelDiscovery.list(
                connection,
                apiKey ?? (connection.credentialSource.kind === "environment-variable"
                    ? process.env[connection.credentialSource.environmentVariableName]
                    : credentialStore?.get(connection.id))
            )
        },
        createConnectionId: randomUUID,
        backups: new SqliteBackupSnapshotCreator(database),
        credentialStore,
    };
}
