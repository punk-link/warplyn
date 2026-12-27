import type { ArticleService } from "#server/application/articles/services/article-service";
import type {
    AssistantRepository,
    ArticlesRepository,
    EditorialArtifactsRepository,
    EditorialSessionsRepository,
    FactChecksRepository,
    MaterialsRepository,
    SettingsRepository,
    StyleCorpusRepository,
} from "#server/infrastructure/persistence/index";


export interface TestPersistence {
    articles: ArticlesRepository;
    articleService: ArticleService;
    assistant: AssistantRepository;
    editorialArtifacts: EditorialArtifactsRepository;
    editorialSessions: EditorialSessionsRepository;
    factChecks: FactChecksRepository;
    materials: MaterialsRepository;
    settings: SettingsRepository;
    styleCorpus: StyleCorpusRepository;
}
