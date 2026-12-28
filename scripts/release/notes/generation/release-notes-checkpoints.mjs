import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { git } from "../evidence/release-notes-range.mjs";


export function releaseReviewCheckpoint(cwd, model, commits = []) {
    if (!cwd)
        return { read: () => undefined, write: () => undefined };

    const directory = resolve(cwd, git(["rev-parse", "--git-path", "release-notes-cascade"], cwd));
    mkdirSync(directory, { recursive: true });
    const pathFor = (request) => resolve(directory, `${createHash("sha256").update(JSON.stringify({ model, request })).digest("hex")}.json`);


    function legacyPath(request) {
        const path = pathFor(request);
        if (request.input.stage !== "review" || existsSync(path) || commits.length < 2)
            return path;

        const input = { ...request.input, sourceCommit: commits.at(-2) };

        return pathFor({ ...request, input });
    }


    return {
        read(request) {
            const stable = pathFor(reviewKey(request));
            const path = existsSync(stable) ? stable : legacyPath(request);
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
            const path = pathFor(reviewKey(request));
            const temporary = `${path}.${process.pid}.tmp`;
            writeFileSync(temporary, JSON.stringify(result), { mode: 0o600 });
            renameSync(temporary, path);
        },
    };
}


function reviewKey(request) {
    if (request.input.stage !== "review")
        return request;

    return { ...request, input: { ...request.input, sourceCommit: undefined } };
}
