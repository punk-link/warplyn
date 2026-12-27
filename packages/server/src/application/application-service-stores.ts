import type { AssistantArtifactStore } from "./assistant/ports/assistant-artifact-store.js";
import type { AssistantStore } from "./assistant/ports/assistant-store.js";
import type { ArticleStore } from "./articles/ports/article-store.js";
import type { ArticleDraftStore } from "./articles/ports/article-draft-store.js";
import type { ArticleRevisionStore } from "./articles/ports/article-revision-store.js";
import type { ArticleGeneratedMetadataStore } from "./articles/ports/article-generated-metadata-store.js";
import type { StyleCorpusStore } from "./capabilities/ports/style-corpus-store.js";
import type { FactCheckService } from "./editorial/fact-checking/services/fact-check-service.js";
import type { FactCheckRunStore } from "./editorial/fact-checking/ports/fact-check-run-store.js";
import type { ApplicationModelResolver } from "./application-model-resolver.js";


export interface ApplicationServiceStores {
    articles: ArticleStore & ArticleDraftStore & ArticleRevisionStore & ArticleGeneratedMetadataStore;
    styleCorpus: StyleCorpusStore;
    assistant: AssistantStore;
    artifacts: AssistantArtifactStore;
    engines: ApplicationModelResolver;
    factChecks?: ConstructorParameters<typeof FactCheckService>[0] & FactCheckRunStore;
}
