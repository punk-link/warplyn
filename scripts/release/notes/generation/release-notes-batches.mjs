import assert from "node:assert/strict";
import { createHash } from "node:crypto";


function prefixLength(text, limit) {
    let low = 1;
    let high = Math.min(text.length, limit);
    while (low < high) {
        const middle = Math.ceil((low + high) / 2);
        if (JSON.stringify(text.slice(0, middle)).length <= limit)
            low = middle;
        else
            high = middle - 1;
    }

    if (low === text.length)
        return low;

    const hunk = text.lastIndexOf("\n@@", low - 1);
    if (hunk > low / 2)
        return hunk + 1;

    const line = text.lastIndexOf("\n", low - 1);

    return line > low / 2 ? line + 1 : low;
}


function evidenceChunks(change, limit) {
    const chunks = [];
    for (const section of ["patch", "uncommittedPatch"]) {
        let remaining = change[section];
        if (typeof remaining !== "string")
            continue;

        do {
            const length = prefixLength(remaining, limit);
            const patch = remaining.slice(0, length);
            const part = chunks.length + 1;
            const fingerprint = createHash("sha256").update(JSON.stringify([change.path, section, part, patch])).digest("hex");
            chunks.push(
                {
                    fingerprint,
                    path: change.path,
                    sourcePaths: change.sourcePaths,
                    workingTree: Boolean(change.uncommittedPatch || change.workingTree),
                    section,
                    part,
                    patch
                }
            );
            remaining = remaining.slice(length);
        } while (remaining.length);
    }

    return chunks.map((chunk) => ({ ...chunk, parts: chunks.length }));
}


export function releaseContextBatches(context, limit = 120_000) {
    const { changes = [], history, ...metadata } = context;
    const overhead = JSON.stringify({ ...metadata, changes: [] }).length;
    assert(overhead < limit / 4, "Release comparison metadata is too large for bounded review.");
    const sources = [...changes];
    if (history)
        sources.push({ path: "(commit history)", patch: history });

    const chunks = sources.flatMap((change) => evidenceChunks(change, Math.floor(limit / 2) - overhead - 1024))
        .map((chunk, index) => ({ ...chunk, id: `E${index + 1}` }));
    const batches = [];
    let batch = [];
    for (const chunk of chunks) {
        if (JSON.stringify({ ...metadata, changes: [...batch, chunk] }).length > limit) {
            assert(batch.length, "An evidence path is too large for bounded review.");
            batches.push({ ...metadata, changes: batch });
            batch = [];
        }

        batch.push(chunk);
    }

    if (batch.length || !batches.length)
        batches.push({ ...metadata, changes: batch });

    return batches;
}
