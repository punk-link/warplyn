import { DatabaseSync } from "node:sqlite";
import { migrations } from "../migrations/migrations.js";
import { chmodSync, copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSnapshotError } from "./database-snapshot-error.js";


export type SqliteDatabase = DatabaseSync;
export const DATABASE_ERROR = {
    SNAPSHOT_INTEGRITY: "integrity",
    SNAPSHOT_FOREIGN_KEYS: "foreign-keys",
    SNAPSHOT_SCHEMA: "schema",
} as const;


function readSnapshotRows(database: DatabaseSync, statement: string): Record<string, unknown>[] {
    return database.prepare(statement).all() as Record<string, unknown>[];
}


function validateSnapshotIntegrity(database: DatabaseSync): void {
    const integrity = readSnapshotRows(database, "PRAGMA integrity_check");
    if (integrity.length !== 1 || integrity[0]?.integrity_check !== "ok")
        throw new DatabaseSnapshotError(DATABASE_ERROR.SNAPSHOT_INTEGRITY);

    if (readSnapshotRows(database, "PRAGMA foreign_key_check").length > 0)
        throw new DatabaseSnapshotError(DATABASE_ERROR.SNAPSHOT_FOREIGN_KEYS);
}


function validateSnapshotSchema(database: DatabaseSync): void {
    const known = new Map<number, string>(migrations.map((migration) => [migration.version, migration.name]));
    const applied = readSnapshotRows(database, "SELECT version, name FROM schema_migrations ORDER BY version");
    if (applied.length === 0 || applied.some((migration) => typeof migration.version !== "number" || known.get(migration.version) !== migration.name))
        throw new DatabaseSnapshotError(DATABASE_ERROR.SNAPSHOT_SCHEMA);
}


/** Checks an unopened backup without running migrations or changing its contents. */
export function validateDatabaseSnapshot(filename: string): void {
    let database: DatabaseSync | undefined;
    let writableSnapshotDirectory: string | undefined;
    try {
        writableSnapshotDirectory = mkdtempSync(join(tmpdir(), "warplyn-snapshot-validation-"));
        const validationCopy = join(writableSnapshotDirectory, "snapshot.sqlite");
        copyFileSync(filename, validationCopy);
        restrictFilePermissions(validationCopy);
        database = new DatabaseSync(validationCopy, { readOnly: true });
        validateSnapshotIntegrity(database);
        validateSnapshotSchema(database);
    } catch (error) {
        if (error instanceof DatabaseSnapshotError)
            throw error;

        throw new DatabaseSnapshotError(DATABASE_ERROR.SNAPSHOT_INTEGRITY);
    } finally {
        database?.close();
        if (writableSnapshotDirectory)
            rmSync(writableSnapshotDirectory, { recursive: true, force: true });
    }
}


function restrictFilePermissions(path: string): void {
    if (process.platform !== "win32" && existsSync(path))
        chmodSync(path, 0o600);
}


function restrictDatabasePermissions(filename: string): void {
    for (const path of [filename, `${filename}-wal`, `${filename}-shm`, `${filename}-journal`])
        restrictFilePermissions(path);
}


export function openDatabase(filename: string): SqliteDatabase {
    restrictDatabasePermissions(filename);
    const database = new DatabaseSync(filename);
    database.function("unicode_character_count", { deterministic: true }, (value) => Array.from(String(value)).length);
    restrictDatabasePermissions(filename);
    database.exec("PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
    applyPendingDatabaseMigrations(database);
    restrictDatabasePermissions(filename);

    return database;
}


function applyPendingDatabaseMigrations(database: DatabaseSync): void {
    database.exec("BEGIN IMMEDIATE;");
    try {
        database.exec(
            `
            CREATE TABLE IF NOT EXISTS schema_migrations (
            version INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL
            );
`
        );
        const applied = new Set(
            database.prepare("SELECT version FROM schema_migrations ORDER BY version")
                .all()
                .map((row) => Number(row.version)),
        );

        for (const migration of migrations) {
            if (applied.has(migration.version))
                continue;

            database.exec(migration.sql);
            database.prepare("INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)")
                .run(migration.version, migration.name, new Date().toISOString());
        }

        database.exec("COMMIT;");
    } catch (error) {
        database.exec("ROLLBACK;");
        throw error;
    }

}
