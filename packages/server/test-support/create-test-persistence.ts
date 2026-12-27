import { ArticleService } from "#server/application/articles/services/article-service";
import {
    AssistantRepository,
    ArticlesRepository,
    EditorialArtifactsRepository,
    EditorialSessionsRepository,
    FactChecksRepository,
    MaterialsRepository,
    SettingsRepository,
    StyleCorpusRepository,
    type SqliteDatabase,
} from "#server/infrastructure/persistence/index";
import type { TestPersistence } from "./test-persistence.js";


export function createTestPersistence(database: SqliteDatabase): TestPersistence {
    const articles = new ArticlesRepository(database);
    const assistant = new AssistantRepository(database);
    const editorialArtifacts = new EditorialArtifactsRepository(database);
    const editorialSessions = new EditorialSessionsRepository(database, (articleId) => Boolean(articles.getArticle(articleId)));
    const factChecks = new FactChecksRepository(database);
    const materials = new MaterialsRepository(database);
    const settings = new SettingsRepository(database);
    const styleCorpus = new StyleCorpusRepository(database);
    assistant.seedGreetings();

    return {
        articles,
        articleService: new ArticleService(articles, assistant),
        assistant,
        editorialArtifacts,
        editorialSessions,
        factChecks,
        materials,
        settings,
        styleCorpus,
    };
}
