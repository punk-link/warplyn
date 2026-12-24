import type { AssistantArtifactStore } from "./assistant/assistant-artifact-store.js";
import type { AssistantStore } from "./assistant/assistant-store.js";
import type { ArticleStore } from "./articles/article-store.js";
import type { ArticleDraftStore } from "./articles/article-draft-store.js";
import type { ArticleRevisionStore } from "./articles/contracts/article-revision-store.js";
import type { ArticleGeneratedMetadataStore } from "./articles/article-generated-metadata-store.js";
import type { StyleCorpusStore } from "./capabilities/contracts/style-corpus-store.js";
import type { FactCheckService } from "./editorial/fact-checking/fact-check-service.js";
import type { FactCheckRunStore } from "./editorial/fact-checking/fact-check-run-store.js";
import type { ApplicationModelResolver } from "./application-model-resolver.js";


export interface ApplicationServiceStores {
    articles: ArticleStore & ArticleDraftStore & ArticleRevisionStore & ArticleGeneratedMetadataStore;
    styleCorpus: StyleCorpusStore;
    assistant: AssistantStore;
    artifacts: AssistantArtifactStore;
    engines: ApplicationModelResolver;
    factChecks?: ConstructorParameters<typeof FactCheckService>[0] & FactCheckRunStore;
}
