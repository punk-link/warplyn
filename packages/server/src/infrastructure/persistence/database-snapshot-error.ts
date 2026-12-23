export class DatabaseSnapshotError extends Error {
    constructor(readonly code: "integrity" | "foreign-keys" | "schema") {
        super(code);
    }
}
