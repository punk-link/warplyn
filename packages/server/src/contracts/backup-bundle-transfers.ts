import type { BackupBundleManifest } from "@skladno/shared";


export interface BackupBundleTransfers {
    createExport(): Promise<{ id: string; manifest: BackupBundleManifest }>;
    readExport(id: string, index: number): Promise<Uint8Array>;
    remove(id: string): Promise<void>;
    beginImport(value: unknown): Promise<string>;
    writeImport(id: string, index: number, bytes: Uint8Array): Promise<void>;
    restoreImport(id: string): Promise<void>;
}
