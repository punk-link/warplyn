import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import type { SqliteDatabase } from "../../infrastructure/persistence/index.js";


export function captureProtectedStateFingerprint(database: SqliteDatabase, directory: string, requestId: string, articleId: string): string {
    const databaseFingerprint = getProtectedDatabaseFingerprint(database, requestId, articleId);
    const skillFingerprint = getSkillFingerprint(directory);
    return createHash("sha256").update(`${databaseFingerprint}:${skillFingerprint}`).digest("hex");
}


export function getPersistedArtifactCount(database: SqliteDatabase, articleId: string): number {
    const row = database.prepare("SELECT COUNT(*) AS count FROM editorial_artifacts WHERE article_id = ?").get(articleId) as { count: number };
    return Number(row.count);
}


function getProtectedDatabaseFingerprint(database: SqliteDatabase, requestId: string, articleId: string): string {
    const allowedArtifactIds = new Set(database.prepare("SELECT id FROM editorial_artifacts WHERE article_id = ?")
        .all(articleId).map((row) => String(Reflect.get(row, "id"))));
    const tables = database.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
        .all().map((row) => String(Reflect.get(row, "name")));
    const state = tables.map((table) => {
        const safeTable = table.replaceAll('"', '""');
        const rows = database.prepare(`SELECT * FROM "${safeTable}"`).all() as Record<string, unknown>[];
        const protectedRows = rows.filter((row) => !isAllowedRequestOrArtifactRow(table, row, requestId, articleId, allowedArtifactIds));
        protectedRows.sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right)));
        return [table, protectedRows];
    });
    return createHash("sha256").update(JSON.stringify(state)).digest("hex");
}


function isAllowedRequestOrArtifactRow(table: string, row: Record<string, unknown>, requestId: string,
    articleId: string, artifactIds: ReadonlySet<string>): boolean {
    if (table === "assistant_requests")
        return row.id === requestId;

    if (table === "assistant_messages" || table === "assistant_capability_executions")
        return row.request_id === requestId;

    if (table === "editorial_artifacts")
        return row.article_id === articleId;

    if (["source_citations", "fact_check_runs", "fact_occurrences"].includes(table))
        return typeof row.editorial_artifact_id === "string" && artifactIds.has(row.editorial_artifact_id);

    return false;
}


function getSkillFingerprint(directory: string): string {
    const roots = ["skills", "skill-history", "skill-staging"];
    const files: { path: string; hash: string }[] = [];
    for (const root of roots)
        collectSkillFiles(directory, join(directory, root), files);

    files.sort((left, right) => left.path.localeCompare(right.path));
    return createHash("sha256").update(JSON.stringify(files)).digest("hex");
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


function isMissingPath(error: unknown): boolean {
    return Boolean(error && typeof error === "object" && "code" in error && error.code === "ENOENT");
}
