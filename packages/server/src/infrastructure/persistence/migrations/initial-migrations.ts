export const initialMigrations = [
    {
        version: 1,
        name: "article_workspace",
        sql: `
        CREATE TABLE author_materials (
            id TEXT PRIMARY KEY, name TEXT NOT NULL, content TEXT NOT NULL,
            created_at TEXT NOT NULL, updated_at TEXT NOT NULL
        );
        CREATE TABLE articles (
            id TEXT PRIMARY KEY, title TEXT NOT NULL,
            current_revision_id TEXT,
            created_at TEXT NOT NULL, updated_at TEXT NOT NULL
        );
        CREATE TABLE article_revisions (
            id TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
            content TEXT NOT NULL, provenance_json TEXT NOT NULL,
            restored_from_revision_id TEXT REFERENCES article_revisions(id), created_at TEXT NOT NULL
        );
        CREATE INDEX article_revisions_article_created ON article_revisions(article_id, created_at, id);
        CREATE TABLE editorial_artifacts (
            id TEXT PRIMARY KEY, article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
            revision_id TEXT NOT NULL REFERENCES article_revisions(id) ON DELETE RESTRICT,
            kind TEXT NOT NULL, content TEXT NOT NULL, created_at TEXT NOT NULL
        );
        CREATE INDEX editorial_artifacts_article_created ON editorial_artifacts(article_id, created_at, id);
        CREATE TABLE source_citations (
            id TEXT PRIMARY KEY, editorial_artifact_id TEXT NOT NULL REFERENCES editorial_artifacts(id) ON DELETE CASCADE,
            url TEXT NOT NULL, title TEXT, excerpt TEXT, uncertainty TEXT, created_at TEXT NOT NULL
        );
        CREATE INDEX source_citations_editorial_artifact_created ON source_citations(editorial_artifact_id, created_at, id);
        CREATE TABLE app_settings (
            key TEXT PRIMARY KEY, value_json TEXT NOT NULL, updated_at TEXT NOT NULL
        );
`,
    },
    {
        version: 2,
        name: "editorial_sessions_article",
        sql: `
        CREATE TABLE editorial_sessions (
            article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
            previous_response_id TEXT NOT NULL,
            updated_at TEXT NOT NULL
        );
`,
    },
    {
        version: 3,
        name: "style_corpus_profiles",
        sql: `
        CREATE TABLE style_corpus_items (
            author_material_id TEXT PRIMARY KEY REFERENCES author_materials(id) ON DELETE CASCADE,
            created_at TEXT NOT NULL
        );
        CREATE TABLE style_profiles (
            id INTEGER PRIMARY KEY CHECK (id = 1),
            profile_json TEXT NOT NULL, updated_at TEXT NOT NULL
        );
`,
    },
    {
        version: 4,
        name: "translation_article_links",
        sql: `
        ALTER TABLE articles ADD COLUMN language TEXT;
        ALTER TABLE articles ADD COLUMN source_article_id TEXT REFERENCES articles(id) ON DELETE
            SET NULL;
        ALTER TABLE articles ADD COLUMN source_revision_id TEXT REFERENCES article_revisions(id) ON DELETE
            SET NULL;
        CREATE INDEX articles_source_article ON articles(source_article_id);
`,
    },
    {
        version: 5,
        name: "article_creation_metadata",
        sql: `
        ALTER TABLE articles ADD COLUMN audience TEXT;
        ALTER TABLE articles ADD COLUMN publishing_profile_id TEXT;
        `,
    },
    {
        version: 6,
        name: "article_workflow_stage",
        sql: `
        ALTER TABLE articles ADD COLUMN workflow_stage TEXT NOT NULL DEFAULT 'talking_points';
        `,
    },
    {
        version: 7,
        name: "article_drafts",
        sql: `
        CREATE TABLE article_drafts (
            article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
            content TEXT NOT NULL,
            base_revision_id TEXT NOT NULL REFERENCES article_revisions(id) ON DELETE RESTRICT,
            version INTEGER NOT NULL CHECK (version > 0),
            updated_at TEXT NOT NULL
        );
`,
    },
];
