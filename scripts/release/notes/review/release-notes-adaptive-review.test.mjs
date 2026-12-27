import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { generateReleaseNotes } from "../generation/generate-release-notes.mjs";
import { git } from "../evidence/release-notes-range.mjs";


// Product scenarios: application.release-summary-evidence
const draft = {
    maintenanceOnly: false,
    security: false,
    securityReason: "",
    securityCommits: [],
    entries: [{ text: "Recover Drafts after restarting.", commits: ["abc"], bugFix: true }]
};
const context = {
    previousTag: "v1.0.0",
    previousCommit: "baseline",
    sourceCommit: "source",
    version: "1.0.1",
    changes: [{ path: "packages/web/src/recovery.ts", patch: "Original source evidence\n".repeat(500) }]
};


function completed(result) {
    return new Response(
        JSON.stringify(
            {
                status: "completed",
                output: [
                    {
                        type: "message",
                        status: "completed",
                        content: [{ type: "output_text", text: JSON.stringify(result) }]
                    }
                ]
            }
        )
    );
}


function modelResult(input) {
    if (input.stage === "verify")
        return { supported: true, contradicted: false, shippedBugFix: true, securityFix: false, reason: "Source confirms the claim." };

    const findings = input.findings ?? input.changes.map(
        (change) => ({
            kind: "bugFix",
            text: "Draft recovery works.",
            commits: ["abc"],
            evidenceIds: [change.id],
            uncertainty: ""
        })
    );
    if (input.stage !== "synthesize")
        return { complete: true, findings };

    assert(findings.every((finding) => finding.text !== "Discard this partial finding."));

    return { draft, entryEvidence: [[...new Set(findings.flatMap((finding) => finding.evidenceIds))]], securityEvidenceIds: [] };
}


function config(override = () => undefined, extra = {}) {
    return {
        apiKey: "test-secret",
        model: "test-model",
        commits: ["abc"],
        context,
        print: () => undefined,
        ...extra,
        fetchResponse: async (_url, options) => {
            const input = JSON.parse(JSON.parse(options.body).input);
            const result = await override(input);
            if (result instanceof Response)
                return result;

            return completed(result ?? modelResult(input));
        }
    };
}


function incomplete(input) {
    const result = modelResult(input);
    return { ...result, complete: false, findings: [{ ...result.findings[0], text: "Discard this partial finding." }] };
}


function repository(t) {
    const cwd = mkdtempSync(join(tmpdir(), "warplyn-adaptive-review-test-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    git(["init", "--initial-branch=main"], cwd);

    return cwd;
}


test(
    "incomplete single chunks subdivide losslessly while final verification retrieves the original evidence",
    async () => {
        const excerpts = [];
        let subdivisions = 0;
        let verifiedOriginal = false;
        const result = await generateReleaseNotes(
            config(
                (input) => {
                    if (input.stage === "review") {
                        assert.equal(input.changes.length, 1);
                        const chunk = input.changes[0];
                        if (chunk.patch.length > 2000) {
                            subdivisions++;
                            return incomplete(input);
                        }

                        excerpts.push(chunk);
                    }

                    if (input.stage === "verify") {
                        assert.equal(input.changes[0].patch, context.changes[0].patch);
                        assert.equal(input.changes[0].excerpt, undefined);
                        verifiedOriginal = true;
                    }
                }
            )
        );
        assert.deepEqual(result, draft);
        assert(subdivisions > 1 && verifiedOriginal);
        assert.equal(excerpts.map((chunk) => chunk.patch).join(""), context.changes[0].patch);
        let offset = 0;
        for (const chunk of excerpts) {
            assert.equal(chunk.excerpt.start, offset);
            offset = chunk.excerpt.end;
            assert.equal(chunk.excerpt.total, context.changes[0].patch.length);
        }

        assert.equal(offset, context.changes[0].patch.length);
        assert.equal(new Set(excerpts.map((chunk) => chunk.id)).size, 1);
    }
);


test(
    "missing coverage and provider-truncated responses automatically retry smaller excerpts",
    async () => {
        for (const failure of ["coverage", "output", "message"]) {
            let failed = 0;
            let completedChildren = 0;
            const result = await generateReleaseNotes(
                config(
                    (input) => {
                        if (input.stage !== "review")
                            return undefined;

                        if (input.changes[0].patch.length <= 7000) {
                            completedChildren++;
                            return undefined;
                        }

                        failed++;
                        if (failure === "coverage")
                            return { complete: true, findings: [] };

                        const status = failure === "output" ? "incomplete" : "completed";

                        return new Response(JSON.stringify({ status, output: [{ type: "message", status: "incomplete", content: [] }] }));
                    }
                )
            );
            assert.deepEqual(result, draft);
            assert.equal(failed, 1);
            assert.equal(completedChildren, 2);
        }
    }
);


test(
    "nested subdivisions keep all files and the global limit of three concurrent requests",
    async () => {
        const changes = Array.from({ length: 12 }, (_, index) => ({ path: `source-${index}.ts`, patch: "x".repeat(30_000) }));
        let active = 0;
        let maximum = 0;
        const seen = [];
        const result = await generateReleaseNotes(
            config(
                async (input) => {
                    active++;
                    maximum = Math.max(maximum, active);
                    await new Promise((resolve) => setTimeout(resolve, 2));
                    active--;
                    if (input.stage === "review") {
                        if (input.changes.length > 1)
                            return incomplete(input);

                        seen.push(input.changes[0].path);
                    }
                },
                { context: { ...context, changes } }
            )
        );
        assert.deepEqual(result, draft);
        assert.equal(maximum, 3);
        assert.deepEqual(seen.sort(), changes.map((change) => change.path).sort());
    }
);


test(
    "incomplete consolidation reviews smaller groups without dropping existing findings",
    async () => {
        const changes = Array.from({ length: 8 }, (_, index) => ({ path: `source-${index}.ts`, patch: "small source" }));
        let splits = 0;
        const result = await generateReleaseNotes(
            config(
                (input) => {
                    if (input.stage === "consolidate" && input.findings.length > 2) {
                        splits++;
                        return incomplete(input);
                    }

                    if (input.stage === "synthesize")
                        assert.equal(new Set(input.findings.flatMap((finding) => finding.evidenceIds)).size, changes.length);
                },
                { context: { ...context, changes } }
            )
        );
        assert.deepEqual(result, draft);
        assert.equal(splits, 3);
    }
);


test(
    "budget retries reuse subdivision decisions and completed children without storing partial findings",
    async (t) => {
        const cwd = repository(t);
        let failedParents = 0;
        let calls = 0;
        const override = (input) => {
            calls++;
            if (input.stage === "review" && input.changes[0].patch.length > 7000) {
                failedParents++;
                return incomplete(input);
            }
        };
        const budgetPattern = /budget reached/;
        await assert.rejects(() => generateReleaseNotes(config(override, { cwd, maxRequests: 2 })), budgetPattern);
        assert.equal(calls, 2);
        assert.deepEqual(await generateReleaseNotes(config(override, { cwd })), draft);
        assert.equal(failedParents, 1);
        const completedCalls = calls;
        assert.deepEqual(await generateReleaseNotes(config(override, { cwd, maxRequests: 1 })), draft);
        assert.equal(calls, completedCalls);
        const directory = join(cwd, ".git/release-notes-cascade");
        const saved = readdirSync(directory).map((name) => readFileSync(join(directory, name), "utf8")).join("\n");
        assert(saved.includes("subdivide-v1"));
        assert(!saved.includes("Discard this partial finding."));
        assert(!saved.includes("test-secret") && !saved.includes("Original source evidence"));
    }
);


test(
    "persistent incompleteness stops at the minimum excerpt and can recover on a later invocation",
    async (t) => {
        const cwd = repository(t);
        const small = { ...context, changes: [{ path: "tiny.ts", patch: "small evidence" }] };
        const minimumPattern = /could not finish the reduced tiny.ts review.*No partial findings/;
        let calls = 0;
        await assert.rejects(
            () => generateReleaseNotes(
                config(
                    (input) => {
                        calls++;
                        return incomplete(input);
                    },
                    { cwd, context: small }
                )
            ),
            minimumPattern
        );
        assert.equal(calls, 1);
        assert.deepEqual(await generateReleaseNotes(config(() => undefined, { cwd, context: small })), draft);
    }
);


test(
    "authentication errors do not trigger subdivision or citation correction",
    async () => {
        let calls = 0;
        await assert.rejects(
            () => generateReleaseNotes(
                config(
                    () => {
                        calls++;
                        return new Response("private provider error", { status: 401 });
                    }
                )
            )
        );
        assert.equal(calls, 1);
    }
);
