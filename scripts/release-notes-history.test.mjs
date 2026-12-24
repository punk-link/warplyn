import assert from "node:assert/strict";
import test from "node:test";
import { releaseHistoryIndex, reviewCommitIds } from "./release-notes-history.mjs";


// Product scenarios: application.release-summary-evidence
test(
    "chunk reviewers receive commits for their files, compacted catalogs, and pending work",
    () => {
        const first = "a".repeat(40);
        const second = "b".repeat(40);
        const history = `${first} First change\n\npackages/web/src/recovery.ts\n\n${second} Locale wording\n\nlocales/es/new.ts\n`;
        const index = releaseHistoryIndex(history);
        const all = [first, second, "working-tree"];
        assert.deepEqual(reviewCommitIds({ changes: [{ path: "packages/web/src/recovery.ts" }] }, all, index), [first]);
        assert.deepEqual(
            reviewCommitIds({ changes: [{ path: "locales/es", sourcePaths: ["locales/es/new.ts"], workingTree: true }] }, all, index),
            [second, "working-tree"]
        );
        assert.deepEqual(reviewCommitIds({ changes: [{ path: "(commit history)", patch: `${second} Locale wording\n` }] }, all, index), [second]);
        assert.deepEqual(reviewCommitIds({ findings: [{ commits: [second] }, { commits: [second] }] }, all, index), [second]);
        assert.deepEqual(reviewCommitIds({ claim: { commits: [first] } }, all, index), [first]);
    }
);
