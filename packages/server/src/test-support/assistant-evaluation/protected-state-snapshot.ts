export interface ProtectedStateSnapshot {
    tables: Record<string, Record<string, { serialized: string; values: Record<string, unknown> }>>;
    skillFiles: Record<string, string>;
}
