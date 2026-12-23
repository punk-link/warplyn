export const laterMigrations = [
    {
        version: 19,
        name: "revision_descriptions",
        sql: "ALTER TABLE article_revisions ADD COLUMN description TEXT;",
    },
    {
        version: 20,
        name: "assistant_checkpoint_artifact_rejection",
        sql: "ALTER TABLE editorial_artifacts ADD COLUMN rejected_at TEXT;",
    },
    {
        version: 21,
        name: "assistant_conversational_edits",
        sql: `
        CREATE TABLE assistant_conversation_modes (
            article_id TEXT PRIMARY KEY REFERENCES articles(id) ON DELETE CASCADE,
            mode TEXT NOT NULL CHECK (mode IN ('review', 'direct'))
        );
        INSERT INTO assistant_conversation_modes (article_id, mode)
            SELECT DISTINCT article_id, 'review'
            FROM assistant_requests;
        ALTER TABLE assistant_messages ADD COLUMN edit_candidate_json TEXT;
        ALTER TABLE assistant_messages ADD COLUMN applied_revision_id TEXT REFERENCES article_revisions(id);
`,
    },
    {
        version: 22,
        name: "durable_facts_and_occurrences",
        sql: `
        CREATE TABLE facts (
            id TEXT PRIMARY KEY,
            article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
            first_claim TEXT NOT NULL,
            created_at TEXT NOT NULL
        );
        CREATE TABLE fact_occurrences (
            id TEXT PRIMARY KEY,
            fact_id TEXT NOT NULL REFERENCES facts(id) ON DELETE CASCADE,
            editorial_artifact_id TEXT NOT NULL REFERENCES fact_check_runs(editorial_artifact_id) ON DELETE CASCADE,
            revision_id TEXT NOT NULL REFERENCES article_revisions(id) ON DELETE RESTRICT,
            claim TEXT NOT NULL,
            checked_at TEXT NOT NULL,
            reused_from_revision_id TEXT REFERENCES article_revisions(id)
        );
        CREATE INDEX fact_occurrences_fact_revision ON fact_occurrences(fact_id, revision_id);
`,
    },
    {
        version: 23,
        name: "assistant_message_request_lookup",
        sql: "CREATE INDEX assistant_messages_request_role_created ON assistant_messages(request_id, role, created_at, id);",
    },
    {
        version: 24,
        name: "style_profile_typography_rules",
        sql: "ALTER TABLE style_corpus_settings ADD COLUMN typography_json TEXT NOT NULL DEFAULT '[]';",
    },
    {
        version: 25,
        name: "language_scoped_typography",
        sql: `ALTER TABLE style_corpus_settings ADD COLUMN typography_configuration_json TEXT NOT NULL
            DEFAULT '{"version":1,"languages":{}}';
            ALTER TABLE article_style_rules ADD COLUMN typography_json TEXT;`,
    },
    {
        version: 26,
        name: "generated_revision_descriptions",
        sql: `CREATE TABLE generated_revision_descriptions (
            revision_id TEXT PRIMARY KEY REFERENCES article_revisions(id) ON DELETE CASCADE,
            description TEXT NOT NULL
        );`,
    },
    {
        version: 27,
        name: "article_editor_notes",
        sql: `CREATE TABLE article_editor_notes (
            article_id TEXT NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
            id TEXT NOT NULL,
            text TEXT NOT NULL,
            anchor_json TEXT NOT NULL,
            version INTEGER NOT NULL,
            PRIMARY KEY (article_id, id)
        );`,
    },
];
