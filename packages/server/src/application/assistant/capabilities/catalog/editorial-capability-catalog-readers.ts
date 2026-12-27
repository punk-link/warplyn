import { APPLICATION_ERROR, getPublishLimitProfile, isPublishLimitProfileId, type Article } from "@skladno/shared";
import { resolveTypography } from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../../../errors/application-result.js";
import type { ArticleCatalog as ArticleService } from "./article-catalog.js";
import type { EditorialArtifactReader } from "./editorial-artifact-reader.js";
import type { FactCheckReader } from "./fact-check-reader.js";
import type { PublishingSettingsReader as PublishingService } from "./publishing-settings-reader.js";
import type { StyleCorpusManager as StyleCorpusService } from "./style-corpus-manager.js";
import { EDITORIAL_CAPABILITY } from "../definitions/editorial-capability-id.js";
import type { ReadCapability } from "../definitions/read-capability.js";


interface EditorialCapabilityReadDependencies {
    articles: ArticleService;
    artifacts: EditorialArtifactReader;
    publishing: PublishingService;
    styleCorpus: StyleCorpusService;
    factChecks: FactCheckReader;
}


export function readEditorialCapability(
    dependencies: EditorialCapabilityReadDependencies,
    capability: Exclude<ReadCapability, "inspect_proposal_summary">,
    article: Article,
): unknown {
    switch (capability) {
        case EDITORIAL_CAPABILITY.INSPECT_ARTICLE:
            return inspectArticle(article);
        case EDITORIAL_CAPABILITY.INSPECT_LINKED_ARTICLES:
            return inspectLinkedArticles(dependencies.articles, article);
        case EDITORIAL_CAPABILITY.INSPECT_REVISIONS:
            return inspectArticleRevisions(dependencies.articles, article);
        case EDITORIAL_CAPABILITY.INSPECT_DRAFT:
            return inspectArticleDraft(article);
        case EDITORIAL_CAPABILITY.INSPECT_ARTIFACTS:
            return inspectEditorialArtifacts(dependencies.artifacts, article);
        case EDITORIAL_CAPABILITY.INSPECT_FACT_CHECKS:
            return inspectArticleFactChecks(dependencies.factChecks, article);
        case EDITORIAL_CAPABILITY.INSPECT_PUBLISHING_GUIDANCE:
            return inspectPublishingGuidance(dependencies.publishing, article);
        case EDITORIAL_CAPABILITY.INSPECT_STYLE_CORPUS:
            return inspectStyleCorpus(dependencies.styleCorpus, article);
        case EDITORIAL_CAPABILITY.INSPECT_ARTICLE_STYLE_RULES:
            return inspectArticleStyleRules(dependencies.styleCorpus, article);
        case EDITORIAL_CAPABILITY.INSPECT_TRANSLATIONS:
            return readTranslations(dependencies.artifacts, dependencies.articles, article);
    }
}


export function readProposalSummary(artifacts: EditorialArtifactReader, articleId: string, artifactId: string): ApplicationResult<unknown> {
    const artifact = artifacts.getEditorialArtifact(artifactId, articleId);
    if (!artifact)
        return failure(APPLICATION_ERROR.INVALID_REQUEST);

    const content: unknown = JSON.parse(artifact.content);

    return success(
        content && typeof content === "object" && !Array.isArray(content)
            ? { artifactId: artifact.id, summaries: (content as { proposalSummaries?: unknown }).proposalSummaries ?? [] }
            : { artifactId: artifact.id, summaries: [] }
    );
}


function readTranslations(artifacts: EditorialArtifactReader, articles: ArticleService, article: Article): unknown {
    const prepared = artifacts.listEditorialArtifacts(article.id).flatMap(
        (artifact) => {
            try {
                const content = JSON.parse(artifact.content) as { translation?: { targetLanguage?: unknown } };
                return typeof content.translation?.targetLanguage === "string"
                    ? [
                        {
                            artifactId: artifact.id,
                            revisionId: artifact.revisionId,
                            targetLanguage: content.translation.targetLanguage,
                            fresh: artifact.revisionId === article.currentRevisionId
                        }
                    ]
                    : [];
            } catch {
                return [];
            }
        }
    );

    return {
        prepared,
        linked: articles.listArticles()
            .filter((candidate) => candidate.sourceArticleId === article.id)
            .map(
                (candidate) => ({
                    id: candidate.id,
                    title: candidate.title,
                    language: candidate.language,
                    sourceRevisionId: candidate.sourceRevisionId,
                    fresh: candidate.sourceRevisionId === article.currentRevisionId
                })
            )
    };
}


function inspectArticle(article: Article): unknown {
    return {
        id: article.id,
        title: article.title,
        language: article.language,
        audience: article.audience,
        publishingProfileId: article.publishingProfileId,
        currentRevision: { id: article.currentRevision.id, createdAt: article.currentRevision.createdAt, content: article.currentRevision.content }
    };
}


function inspectLinkedArticles(articles: ArticleService, article: Article): unknown {
    return articles.listArticles()
        .filter((candidate) => candidate.id === article.sourceArticleId || candidate.sourceArticleId === article.id)
        .map(
            (candidate) => ({
                id: candidate.id,
                title: candidate.title,
                language: candidate.language,
                sourceArticleId: candidate.sourceArticleId,
                sourceRevisionId: candidate.sourceRevisionId,
                currentRevisionId: candidate.currentRevisionId,
                updatedAt: candidate.updatedAt
            })
        );
}


function inspectArticleRevisions(articles: ArticleService, article: Article): unknown {
    return articles.listRevisions(article.id).map(
        (revision) => ({
            id: revision.id,
            createdAt: revision.createdAt,
            provenance: revision.provenance,
            restoredFromRevisionId: revision.restoredFromRevisionId
        })
    );
}


function inspectArticleDraft(article: Article): unknown {
    if (!article.draft)
        return { state: "none" };

    return {
        state: article.draft.baseRevisionId === article.currentRevisionId ? "current" : "stale",
        baseRevisionId: article.draft.baseRevisionId,
        version: article.draft.version,
        updatedAt: article.draft.updatedAt,
    };
}


function inspectEditorialArtifacts(artifacts: EditorialArtifactReader, article: Article): unknown {
    return artifacts.listEditorialArtifacts(article.id).map(
        ({ id, revisionId, kind, createdAt }) => ({
            id,
            revisionId,
            kind,
            createdAt
        })
    );
}


function inspectArticleFactChecks(factChecks: FactCheckReader, article: Article): unknown {
    return factChecks.listFactChecks(article.id).map(
        (check) => ({
            reviewedRevisionId: check.reviewedRevisionId,
            createdAt: check.createdAt,
            findings: check.findings.map(
                ({ claim, status, sources, uncertainty, checkedAt, occurrenceId, resolution, stale }) => ({
                    claim,
                    status,
                    sources,
                    uncertainty,
                    checkedAt,
                    occurrenceId,
                    resolution,
                    stale
                })
            )
        })
    );
}


function inspectPublishingGuidance(publishing: PublishingService, article: Article): unknown {
    const settings = publishing.getSettings();
    const profileId = isPublishLimitProfileId(article.publishingProfileId) ? article.publishingProfileId : settings.defaultProfileId;
    return {
        profile: getPublishLimitProfile(profileId, settings)
    };
}


function inspectStyleCorpus(styleCorpus: StyleCorpusService, article: Article): unknown {
    const corpus = styleCorpus.get();
    return {
        status: corpus.status,
        itemCount: corpus.items.length,
        rules: corpus.rules,
        typographyRuleCount: resolveTypography(
            article.language,
            corpus.typographyConfiguration,
            styleCorpus.getArticleTypography(article.id)
        ).rules.length,
        currentRevisionIncluded: corpus.items.some((item) => item.revisionId === article.currentRevisionId)
    };
}


function inspectArticleStyleRules(styleCorpus: StyleCorpusService, article: Article): unknown {
    return {
        rules: styleCorpus.getArticleRules(article.id)
    };
}
