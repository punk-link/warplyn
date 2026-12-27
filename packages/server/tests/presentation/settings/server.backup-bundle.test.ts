import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { APPLICATION_ERROR, backupExportsPath, backupImportsPath, HTTP_STATUS, type BackupBundleManifest } from "@skladno/shared";

import type { BackupBundleTransfers } from "../../../src/contracts/backup-bundle-transfers.js";
import type { DiagnosticsWriter } from "../../../src/contracts/diagnostics-writer.js";
import { BackupBundleTransferService } from "../../../src/infrastructure/persistence/backups/backup-bundle-transfer-service.js";
import { createLocalApplication } from "../../../src/local-application.js";
import { createLocalService } from "../../../src/presentation/server.js";


test(
    "browser backup routes transfer a verified Skill bundle through opaque IDs",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-backup-http-"));
        const config = {
            host: "127.0.0.1",
            port: 0,
            webOrigin: "http://localhost:5173",
            databasePath: join(root, "skladno.sqlite"),
            aiModel: "test",
            aiSessionContinuationEnabled: false,
        };
        const application = createLocalApplication(config);
        const skill = join(root, "skills", "clarity");
        mkdirSync(skill, { recursive: true });
        writeFileSync(join(skill, "SKILL.md"), "skill content");
        let restored = false;
        const transfers = new BackupBundleTransferService(
            root,
            () => application.services.settings.createBackup(),
            async () => {
                restored = true;
            }
        );
        const service = createLocalService(config, application.editorial, application.services, undefined, undefined, undefined, transfers);
        service.listen(0, config.host);
        await once(service, "listening");
        const address = service.address();
        assert.ok(address && typeof address !== "string");
        const base = `http://127.0.0.1:${address.port}`;
        try {
            const exportResponse = await fetch(`${base}${backupExportsPath}`, { method: "POST" });
            assert.equal(exportResponse.status, 201);
            const exported = await exportResponse.json() as { id: string; manifest: BackupBundleManifest };
            assert.ok(exported.manifest.files.some((file) => file.path === "skills/clarity/SKILL.md"));

            const importResponse = await fetch(
                `${base}${backupImportsPath}`,
                {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify(exported.manifest),
                }
            );
            assert.equal(importResponse.status, 201);
            const imported = await importResponse.json() as { id: string };
            for (const [index] of exported.manifest.files.entries()) {
                const file = await fetch(`${base}${backupExportsPath}/${exported.id}/${index}`);
                assert.equal(file.status, 200);
                const upload = await fetch(`${base}${backupImportsPath}/${imported.id}/${index}`, { method: "PUT", body: await file.arrayBuffer() });
                assert.equal(upload.status, 204);
            }

            const restore = await fetch(`${base}${backupImportsPath}/${imported.id}/restore`, { method: "POST" });
            assert.equal(restore.status, 204);
            assert.equal(restored, true);
            await fetch(`${base}${backupExportsPath}/${exported.id}`, { method: "DELETE" });
        } finally {
            await new Promise<void>((resolve) => service.close(() => resolve()));
            application.database.close();
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "backup routes and request errors use injected neutral contracts",
    async () => {
        const root = mkdtempSync(join(tmpdir(), "skladno-backup-contracts-"));
        const config = {
            host: "127.0.0.1",
            port: 0,
            webOrigin: "http://localhost:5173",
            databasePath: join(root, "skladno.sqlite"),
            aiModel: "test",
            aiSessionContinuationEnabled: false,
        };
        const application = createLocalApplication(config);
        const manifest = { format: 1, files: [{ path: "database.sqlite", size: 3, sha256: "0".repeat(64) }] } satisfies BackupBundleManifest;
        const calls: string[] = [];
        const diagnosticEvents: { event: string; context: Record<string, unknown> }[] = [];
        const diagnostics: DiagnosticsWriter = {
            write(event, context = {}) {
                diagnosticEvents.push({ event, context });
            },
        };
        const transfers: BackupBundleTransfers = {
            async createExport() {
                calls.push("create-export");
                return { id: "fake-export", manifest };
            },
            async readExport(id, index) {
                calls.push(`read-export:${id}:${index}`);
                if (id === "fault")
                    throw new Error("synthetic transfer failure");

                return new Uint8Array([1, 2, 3]);
            },
            async remove(id) {
                calls.push(`remove:${id}`);
            },
            async beginImport() {
                calls.push("begin-import");
                return "fake-import";
            },
            async writeImport(id, index, bytes) {
                calls.push(`write-import:${id}:${index}:${bytes.length}`);
            },
            async restoreImport(id) {
                calls.push(`restore-import:${id}`);
            },
        };
        const service = createLocalService(config, application.editorial, application.services, diagnostics, undefined, undefined, transfers);
        service.listen(0, config.host);
        await once(service, "listening");
        const address = service.address();
        assert.ok(address && typeof address !== "string");
        const base = `http://127.0.0.1:${address.port}`;

        try {
            const exportResponse = await fetch(`${base}${backupExportsPath}`, { method: "POST" });
            assert.equal(exportResponse.status, HTTP_STATUS.CREATED);
            assert.equal((await exportResponse.json() as { id: string }).id, "fake-export");
            const readResponse = await fetch(`${base}${backupExportsPath}/fake-export/0`);
            assert.equal(readResponse.status, HTTP_STATUS.OK);
            assert.deepEqual([...new Uint8Array(await readResponse.arrayBuffer())], [1, 2, 3]);
            assert.equal((await fetch(`${base}${backupExportsPath}/fake-export`, { method: "DELETE" })).status, HTTP_STATUS.NO_CONTENT);

            const importResponse = await fetch(
                `${base}${backupImportsPath}`,
                {
                    method: "POST",
                    headers: { "content-type": "application/json" },
                    body: JSON.stringify(manifest),
                }
            );
            assert.equal(importResponse.status, HTTP_STATUS.CREATED);
            assert.equal((await importResponse.json() as { id: string }).id, "fake-import");
            assert.equal(
                (await fetch(
                    `${base}${backupImportsPath}/fake-import/0`,
                    {
                        method: "PUT",
                        body: new Uint8Array([4, 5, 6]).buffer,
                    }
                )).status,
                HTTP_STATUS.NO_CONTENT
            );
            assert.equal((await fetch(`${base}${backupImportsPath}/fake-import/restore`, { method: "POST" })).status, HTTP_STATUS.NO_CONTENT);

            const failedRead = await fetch(`${base}${backupExportsPath}/fault/0`);
            assert.equal(failedRead.status, HTTP_STATUS.INTERNAL_SERVER_ERROR);
            assert.deepEqual(await failedRead.json(), { error: { code: APPLICATION_ERROR.EDITORIAL_REQUEST_FAILED } });
            assert.ok(
                diagnosticEvents.some(
                    ({ event, context }) => event === "request.failed" &&
            context.method === "GET" && context.status === HTTP_STATUS.INTERNAL_SERVER_ERROR
                )
            );
            assert.deepEqual(
                calls,
                [
                    "create-export",
                    "read-export:fake-export:0",
                    "remove:fake-export",
                    "begin-import",
                    "write-import:fake-import:0:3",
                    "restore-import:fake-import",
                    "read-export:fault:0",
                ]
            );
        } finally {
            await new Promise<void>((resolve) => service.close(() => resolve()));
            application.database.close();
            rmSync(root, { recursive: true, force: true });
        }
    }
);
