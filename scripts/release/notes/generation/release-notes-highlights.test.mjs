import assert from "node:assert/strict";
import test from "node:test";
import { compactReviewInput } from "../evidence/release-notes-mechanical.mjs";
import { releaseHighlights } from "./release-notes-highlights.mjs";


// Product scenarios: application.release-summary-evidence
test(
    "highlight selection reserves security space and distributes ordinary slots across batches",
    () => {
        const security = [{ kind: "security", text: "s".repeat(117_800) }];
        const ordinary = Array.from({ length: 12 }, (_, index) => ({ kind: "change", text: "x".repeat(900) + index }));
        const fix = { kind: "bugFix", text: "f".repeat(900) };
        assert.deepEqual(releaseHighlights([ordinary, [fix]], security), [...security, ordinary[0], fix]);
        assert.equal(releaseHighlights([ordinary], []).length, 8);
        const overflow = /Security evidence/u;
        assert.throws(() => releaseHighlights([], [...security, ...security]), overflow);
    }
);


test(
    "mechanical review retains string edits and original verification evidence",
    () => {
        const change = { path: "data.json", parts: 1, patch: '@@ -1 +1 @@\n-{"a":"a b"}\n+{ "a": "a b" }\n' };
        const edited = { ...change, patch: change.patch.replace("a b", "ab") };
        const moved = { path: "new.ts", patch: "new file" };
        const rename = "similarity index 100%\nrename from old.ts\nrename to new.ts";
        const input = { stage: "review", changes: [change, edited, moved] };
        const result = compactReviewInput(input, (path) => path === moved.path ? rename : undefined);
        assert(result.changes[0].patch.startsWith("Formatting only"));
        assert.equal(result.changes[1], edited);
        assert.equal(result.changes[2].patch, rename);
        assert.equal(compactReviewInput({ ...input, stage: "verify" }).changes, input.changes);
    }
);
