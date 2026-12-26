import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { git } from "../evidence/release-notes-range.mjs";


export function releaseReviewCheckpoint(cwd, model) {
    if (!cwd)
        return { read: () => undefined, write: () => undefined };

    const directory = resolve(cwd, git(["rev-parse", "--git-path", "release-notes-cascade"], cwd));
    mkdirSync(directory, { recursive: true });
    const pathFor = (request) => resolve(directory, `${createHash("sha256").update(JSON.stringify({ model, request })).digest("hex")}.json`);

    return {
        read(request) {
            const path = pathFor(request);
            if (!existsSync(path))
                return undefined;

            try {
                return JSON.parse(readFileSync(path, "utf8"));
            } catch {
                return undefined;
            }
        },
        write(request, result) {
            assert(result !== undefined, "Cannot checkpoint incomplete release review.");
            const path = pathFor(request);
            const temporary = `${path}.${process.pid}.tmp`;
            writeFileSync(temporary, JSON.stringify(result), { mode: 0o600 });
            renameSync(temporary, path);
        },
    };
}
