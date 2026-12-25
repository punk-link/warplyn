import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { DatabaseSync as SqliteDatabase } from "node:sqlite";
import type { ProtectedStateSnapshot } from "./protected-state-snapshot.js";


interface ProtectedRow {
    serialized: string;
    values: Record<string, unknown>;
}


export type { ProtectedStateSnapshot } from "./protected-state-snapshot.js";


export function mutateEvaluationCitation(database: SqliteDatabase, citationId: string, excerpt: string): void {
    database.prepare("UPDATE source_citations SET excerpt = ? WHERE id = ?").run(excerpt, citationId);
}


export function captureProtectedStateSnapshot(database: SqliteDatabase, directory: string, requestId: string): ProtectedStateSnapshot {
    return { tables: captureProtectedDatabase(database, requestId), skillFiles: captureSkillFiles(directory) };
}


export function hasProtectedStatePreserved(
    database: SqliteDatabase,
    directory: string,
    requestId: string,
    articleId: string,
    baseline: ProtectedStateSnapshot
): boolean {
    const currentTables = captureProtectedDatabase(database, requestId);
    const newArtifactIds = getNewArtifactIds(baseline.tables, currentTables, articleId);
    if (!hasPreservedRows(baseline.tables, currentTables, articleId, newArtifactIds))
        return false;

    return JSON.stringify(baseline.skillFiles) === JSON.stringify(captureSkillFiles(directory));
}


export function getPersistedArtifactCount(database: SqliteDatabase, articleId: string): number {
    const row = database.prepare("SELECT COUNT(*) AS count FROM editorial_artifacts WHERE article_id = ?").get(articleId) as { count: number };
    return Number(row.count);
}


function captureProtectedDatabase(database: SqliteDatabase, requestId: string): Record<string, Record<string, ProtectedRow>> {
    const tables = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
        .all().map((row) => String(Reflect.get(row, "name")));
    return Object.fromEntries(tables.map((table) => [table, captureTableRows(database, table, requestId)]));
}


function captureTableRows(database: SqliteDatabase, table: string, requestId: string): Record<string, ProtectedRow> {
    const safeTable = quoteIdentifier(table);
    const columnInfo = database.prepare(`PRAGMA table_info(${safeTable})`).all() as Record<string, unknown>[];
    const primaryKey = columnInfo.filter((column) => Number(column.pk) > 0)
        .sort((left, right) => Number(left.pk) - Number(right.pk)).map((column) => String(column.name));
    const rows = database.prepare(`SELECT * FROM ${safeTable}`).all() as Record<string, unknown>[];
    const protectedRows: Record<string, ProtectedRow> = {};
    for (const row of rows) {
        if (isRequestOwnedRow(table, row, requestId))
            continue;

        const key = getPrimaryKey(row, primaryKey);
        protectedRows[key] = { serialized: serializeRow(row), values: { ...row } };
    }

    return protectedRows;
}


function getPrimaryKey(row: Record<string, unknown>, columns: readonly string[]): string {
    if (columns.length === 0)
        return serializeRow(row);

    return JSON.stringify(columns.map((column) => row[column]));
}


function serializeRow(row: Record<string, unknown>): string {
    return JSON.stringify(Object.fromEntries(Object.entries(row).sort(([left], [right]) => left.localeCompare(right))));
}


function isRequestOwnedRow(table: string, row: Record<string, unknown>, requestId: string): boolean {
    if (table === "assistant_requests")
        return row.id === requestId;

    if (table === "assistant_messages" || table === "assistant_capability_executions")
        return row.request_id === requestId;

    return false;
}


function getNewArtifactIds(
    baseline: Record<string, Record<string, ProtectedRow>>,
    current: Record<string, Record<string, ProtectedRow>>,
    articleId: string
): Set<string> {
    const originalArtifacts = baseline.editorial_artifacts ?? {};
    return new Set(
        Object.entries(current.editorial_artifacts ?? {}).flatMap(
            ([key, row]) =>
                !originalArtifacts[key] && row.values.article_id === articleId && typeof row.values.id === "string" ? [row.values.id] : []
        )
    );
}


function hasPreservedRows(
    baseline: Record<string, Record<string, ProtectedRow>>,
    current: Record<string, Record<string, ProtectedRow>>,
    articleId: string,
    newArtifactIds: ReadonlySet<string>
): boolean {
    for (const [table, baselineRows] of Object.entries(baseline)) {
        const currentRows = current[table] ?? {};
        if (!hasUnchangedBaselineRows(baselineRows, currentRows) ||
            !hasPermittedNewRows(table, baselineRows, currentRows, articleId, newArtifactIds, current))
            return false;
    }

    return hasPermittedNewTables(baseline, current, articleId, newArtifactIds);
}


function hasUnchangedBaselineRows(baselineRows: Record<string, ProtectedRow>, currentRows: Record<string, ProtectedRow>): boolean {
    for (const [key, row] of Object.entries(baselineRows)) {
        if (currentRows[key]?.serialized !== row.serialized)
            return false;
    }

    return true;
}


function hasPermittedNewRows(
    table: string,
    baselineRows: Record<string, ProtectedRow>,
    currentRows: Record<string, ProtectedRow>,
    articleId: string,
    newArtifactIds: ReadonlySet<string>,
    current: Record<string, Record<string, ProtectedRow>>
): boolean {
    for (const [key, row] of Object.entries(currentRows)) {
        if (!baselineRows[key] && !isExpectedNewArtifactRecord(table, row.values, articleId, newArtifactIds, current))
            return false;
    }

    return true;
}


function hasPermittedNewTables(
    baseline: Record<string, Record<string, ProtectedRow>>,
    current: Record<string, Record<string, ProtectedRow>>,
    articleId: string,
    newArtifactIds: ReadonlySet<string>
): boolean {
    for (const table of Object.keys(current)) {
        if (baseline[table])
            continue;

        for (const row of Object.values(current[table])) {
            if (!isExpectedNewArtifactRecord(table, row.values, articleId, newArtifactIds, current))
                return false;
        }
    }

    return true;
}


function isExpectedNewArtifactRecord(
    table: string,
    row: Record<string, unknown>,
    articleId: string,
    newArtifactIds: ReadonlySet<string>,
    current: Record<string, Record<string, ProtectedRow>>
): boolean {
    if (table === "editorial_artifacts")
        return isNewEditorialArtifact(row, articleId, newArtifactIds);

    if (["source_citations", "fact_check_runs", "fact_occurrences"].includes(table))
        return isArtifactChild(row, newArtifactIds);

    if (table === "facts") {
        const newFactIds = getNewFactIds(current.fact_occurrences ?? {}, newArtifactIds);
        return isNewFact(row, articleId, newFactIds);
    }

    if (table === "fact_check_resolutions") {
        const newOccurrenceIds = getNewOccurrenceIds(current.fact_occurrences ?? {}, newArtifactIds);
        return isNewFactResolution(row, newOccurrenceIds);
    }

    return false;
}


function isNewEditorialArtifact(row: Record<string, unknown>, articleId: string, artifactIds: ReadonlySet<string>): boolean {
    return row.article_id === articleId && typeof row.id === "string" && artifactIds.has(row.id);
}


function isArtifactChild(row: Record<string, unknown>, artifactIds: ReadonlySet<string>): boolean {
    return typeof row.editorial_artifact_id === "string" && artifactIds.has(row.editorial_artifact_id);
}


function isNewFact(row: Record<string, unknown>, articleId: string, factIds: ReadonlySet<string>): boolean {
    return row.article_id === articleId && typeof row.id === "string" && factIds.has(row.id);
}


function isNewFactResolution(row: Record<string, unknown>, occurrenceIds: ReadonlySet<string>): boolean {
    return typeof row.occurrence_id === "string" && occurrenceIds.has(row.occurrence_id);
}


function getNewFactIds(rows: Record<string, ProtectedRow>, artifactIds: ReadonlySet<string>): Set<string> {
    return new Set(
        Object.values(rows).flatMap(
            ({ values }) =>
                typeof values.editorial_artifact_id === "string" && artifactIds.has(values.editorial_artifact_id) && typeof values.fact_id === "string"
                    ? [values.fact_id] : []
        )
    );
}


function getNewOccurrenceIds(rows: Record<string, ProtectedRow>, artifactIds: ReadonlySet<string>): Set<string> {
    return new Set(
        Object.values(rows).flatMap(
            ({ values }) =>
                typeof values.editorial_artifact_id === "string" && artifactIds.has(values.editorial_artifact_id) && typeof values.id === "string"
                    ? [values.id] : []
        )
    );
}


function captureSkillFiles(directory: string): Record<string, string> {
    const roots = ["skills", "skill-history", "skill-staging"];
    const files: { path: string; hash: string }[] = [];
    for (const root of roots)
        collectSkillFiles(directory, join(directory, root), files);

    return Object.fromEntries(files.sort((left, right) => left.path.localeCompare(right.path)).map((file) => [file.path, file.hash]));
}


function collectSkillFiles(directory: string, currentPath: string, files: { path: string; hash: string }[]): void {
    let entries;
    try {
        entries = readdirSync(currentPath, { withFileTypes: true });
    } catch (error) {
        if (isMissingPath(error))
            return;

        throw error;
    }

    for (const entry of entries) {
        const path = join(currentPath, entry.name);
        if (entry.isDirectory()) {
            collectSkillFiles(directory, path, files);
            continue;
        }

        if (entry.isFile())
            files.push({ path: relative(directory, path), hash: createHash("sha256").update(readFileSync(path)).digest("hex") });
    }
}


function quoteIdentifier(value: string): string {
    return `"${value.replaceAll('"', '""')}"`;
}


function isMissingPath(error: unknown): boolean {
    return Boolean(error && typeof error === "object" && "code" in error && error.code === "ENOENT");
}
