import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import Ajv from "ajv";
import { generateReleaseNotes } from "../generation/generate-release-notes.mjs";
import { git } from "./release-notes-range.mjs";
import { normalizeReleaseCitations } from "./release-notes-citation-normalization.mjs";


// Product scenarios: application.release-summary-evidence
const context = {
    previousCommit: "baseline",
    sourceCommit: "source",
    previousTag: "v1.0.0",
    version: "1.0.1",
    changes: [{ path: "packages/web/src/recovery.ts", patch: "-restoreDraft = false\n+restoreDraft = true" }]
};
const draft = {
    maintenanceOnly: false,
    security: false,
    securityReason: "",
    securityCommits: [],
    entries: [{ text: "Recover Drafts after restarting.", bugFix: true, commits: ["abc"] }]
};


function model(input) {
    if (input.stage === "verify")
        return { supported: true, contradicted: false, shippedBugFix: true, securityFix: false, reason: "Source establishes this change." };

    const findings = input.findings ?? input.changes.map(
        (change) => ({
            text: "Draft recovery now works.",
            kind: "bugFix",
            commits: ["abc"],
            evidenceIds: [change.id],
            uncertainty: ""
        })
    );
    if (input.stage !== "synthesize")
        return { complete: true, findings };

    return { draft, entryEvidence: [[...new Set(findings.flatMap((finding) => finding.evidenceIds))]], securityEvidenceIds: [] };
}


function config(override, extra = {}) {
    return {
        apiKey: "test-secret",
        model: "test-model",
        commits: ["abc"],
        context,
        print: () => undefined,
        ...extra,
        fetchResponse: async (_url, options) => {
            const request = JSON.parse(options.body);
            const input = JSON.parse(request.input);
            const result = override(input, request) ?? model(input);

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
    };
}


function repository(t) {
    const cwd = mkdtempSync(join(tmpdir(), "warplyn-citation-test-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    git(["init", "--initial-branch=main"], cwd);

    return cwd;
}


test(
    "review and synthesis schemas restrict citations to the exact evidence and commits supplied",
    async () => {
        const seen = new Set();
        const result = await generateReleaseNotes(
            config(
                (input, request) => {
                    const properties = request.text.format.schema.properties;
                    if (input.stage === "review") {
                        seen.add("review");
                        assert.deepEqual(properties.findings.items.properties.evidenceIds.items.enum, input.allowedEvidenceIds);
                        assert.deepEqual(properties.findings.items.properties.commits.items.enum, input.allowedCommitIds);
                    }

                    if (input.stage === "synthesize") {
                        seen.add("synthesize");
                        assert.deepEqual(properties.entryEvidence.items.items.enum, input.allowedEvidenceIds);
                        assert.deepEqual(properties.draft.properties.entries.items.properties.commits.items.enum, input.allowedCommitIds);
                    }
                }
            )
        );
        assert.deepEqual(result, draft);
        assert.deepEqual([...seen], ["review", "synthesize"]);
    }
);


test(
    "repeated citations are normalized once without model retries and checkpoints retain normalized evidence",
    async (t) => {
        const cwd = repository(t);
        const calls = [];
        const options = config(
            (input) => {
                calls.push(input.stage);
                const value = structuredClone(model(input));
                if (value.findings)
                    for (const finding of value.findings) {
                        finding.commits.push(...finding.commits);
                        finding.evidenceIds.push(...finding.evidenceIds);
                    }

                if (value.draft) {
                    value.draft.entries[0].commits.push("abc", "abc");
                    value.entryEvidence[0].push(...value.entryEvidence[0]);
                }

                return value;
            },
            { cwd }
        );
        assert.deepEqual(await generateReleaseNotes(options), draft);
        assert.deepEqual(calls, ["review", "synthesize", "verify"]);
        assert.deepEqual(await generateReleaseNotes(options), draft);
        assert.equal(calls.length, 3);
        for (const name of readdirSync(join(cwd, ".git/release-notes-cascade"))) {
            const saved = JSON.parse(readFileSync(join(cwd, ".git/release-notes-cascade", name), "utf8"));
            assert.deepEqual(saved, normalizeReleaseCitations(saved));
        }
    }
);


test(
    "citation normalization preserves distinct IDs, invalid references, security and uncertainty without mutating input",
    () => {
        const value = {
            complete: true,
            findings: [
                {
                    kind: "security",
                    uncertainty: "Needs confirmation",
                    commits: ["abc", "bad", "abc"],
                    evidenceIds: ["E2", "E1", "E2", "unknown", "unknown"]
                }
            ],
            draft: {
                security: true,
                securityCommits: ["abc", "abc", "bad"],
                entries: [{ text: "Fix", commits: ["abc", "abc", "bad"] }]
            },
            entryEvidence: [["E2", "E2", "E1"]],
            securityEvidenceIds: ["E2", "E1", "E2"]
        };
        const before = structuredClone(value);
        const normalized = normalizeReleaseCitations(value);
        assert.deepEqual(value, before);
        assert.deepEqual(normalized.findings[0], { ...value.findings[0], commits: ["abc", "bad"], evidenceIds: ["E2", "E1", "unknown"] });
        assert.deepEqual(normalized.draft.securityCommits, ["abc", "bad"]);
        assert.deepEqual(normalized.draft.entries[0].commits, ["abc", "bad"]);
        assert.deepEqual(normalized.entryEvidence, [["E2", "E1"]]);
        assert.deepEqual(normalized.securityEvidenceIds, ["E2", "E1"]);
    }
);


test(
    "large comparisons use short IDs and exact-match schemas without excessive enum values",
    async () => {
        const changes = Array.from({ length: 262 }, (_, index) => ({ path: `packages/web/src/source-${index}.ts`, patch: "source evidence" }));
        let checked = false;
        assert.deepEqual(
            await generateReleaseNotes(
                config(
                    (input, request) => {
                        if (input.stage === "review") {
                            const [first] = model(input).findings;
                            return { complete: true, findings: [{ ...first, evidenceIds: input.allowedEvidenceIds }] };
                        }

                        if (input.stage === "synthesize") {
                            checked = true;
                            assert(input.allowedEvidenceIds.includes("E262"));
                            const schema = request.text.format.schema.properties.entryEvidence.items.items;
                            assert.equal(schema.enum, undefined);
                            const validator = new Ajv();
                            assert(validator.validate(schema, "E1"));
                            assert(validator.validate(schema, "E262"));
                            assert(!validator.validate(schema, "E263"));
                            assert(!validator.validate(schema, "packages/web/src/source-1.ts"));
                        }
                    },
                    { context: { ...context, changes } }
                )
            ),
            draft
        );
        assert(checked);
    }
);


test(
    "invented source or commit citations trigger regeneration from the unchanged original evidence",
    async () => {
        for (const field of ["evidenceIds", "commits"]) {
            const reviewed = [];
            const result = await generateReleaseNotes(
                config(
                    (input) => {
                        if (input.stage !== "review")
                            return undefined;

                        reviewed.push(input);
                        if (!input.citationCorrection) {
                            const value = model(input);
                            return { ...value, findings: [{ ...value.findings[0], [field]: ["invented-reference"] }] };
                        }

                        assert(input.citationCorrection.includes("allowedEvidenceIds"));
                    }
                )
            );
            assert.deepEqual(result, draft);
            assert.equal(reviewed.length, 2);
            assert.deepEqual(reviewed[0].changes, reviewed[1].changes);
        }
    }
);


test(
    "final synthesis also corrects unknown evidence citations before any source claim is accepted",
    async () => {
        let attempts = 0;
        assert.deepEqual(
            await generateReleaseNotes(
                config(
                    (input) => {
                        if (input.stage === "synthesize") {
                            attempts++;
                            if (!input.citationCorrection)
                                return { ...model(input), entryEvidence: [["wrong-source"]] };
                        }
                    }
                )
            ),
            draft
        );
        assert.equal(attempts, 2);
    }
);


function pairedEvidence(cwd) {
    const changes = [...context.changes, { path: "import.ts", patch: "validateImport()" }];
    return { cwd, context: { ...context, changes }, commits: ["abc", "def"] };
}


function pairedFindings(input) {
    const result = model(input);
    result.findings[1].commits = ["def"];
    result.findings[1].kind = "security";

    return result;
}


const secureDraft = {
    ...draft,
    security: true,
    securityReason: "Validate imports.",
    securityCommits: ["def"],
    entries: [...draft.entries, { text: "Validate imports.", commits: ["def"], bugFix: true }]
};


test(
    "a mismatched entry after wording correction gets a separate citation retry before verification",
    async (t) => {
        const stages = [];
        const override = (input) => {
            stages.push(input.stage);
            if (input.stage === "review")
                return pairedFindings(input);

            if (input.stage === "verify")
                return { ...model(input), securityFix: true };

            if (input.stage !== "synthesize")
                return undefined;

            const result = { draft: secureDraft, entryEvidence: [["E1"], ["E2"]], securityEvidenceIds: ["E2"] };
            if (!input.claimFeedback)
                return { ...result, entryEvidence: [] };

            if (!input.citationCorrection)
                return { ...result, entryEvidence: [["E2"], ["E2"]] };

            assert(input.citationCorrection.includes("Each entry commit"));

            return result;
        };
        const settings = config(override, pairedEvidence(repository(t)));
        assert.deepEqual(await generateReleaseNotes(settings), secureDraft);
        assert.deepEqual(stages, ["review", "synthesize", "synthesize", "synthesize", "verify", "verify", "verify"]);
    }
);


test(
    "a mismatched security commit cannot be checkpointed or verified even if a visible entry supports it",
    async (t) => {
        const cwd = repository(t);
        let attempts = 0;
        const override = (input) => {
            if (input.stage === "review")
                return pairedFindings(input);

            if (input.stage !== "synthesize")
                return undefined;

            attempts++;

            return { draft: { ...secureDraft, securityCommits: ["abc"] }, entryEvidence: [["E1"], ["E2"]], securityEvidenceIds: ["E2"] };
        };
        const invalid = /invalid source or commit citations/;
        await assert.rejects(() => generateReleaseNotes(config(override, pairedEvidence(cwd))), invalid);
        assert.equal(attempts, 2);
        const directory = join(cwd, ".git/release-notes-cascade");
        for (const name of readdirSync(directory))
            assert(!JSON.parse(readFileSync(join(directory, name), "utf8")).draft);
    }
);


test(
    "correction consumes the request budget, resumes without repeating rejected requests, and never stores invalid output",
    async (t) => {
        const cwd = repository(t);
        let rejected = 0;
        let calls = 0;
        const override = (input) => {
            calls++;
            if (input.stage === "review" && !input.citationCorrection) {
                rejected++;
                const value = model(input);
                return { ...value, findings: [{ ...value.findings[0], evidenceIds: ["wrong-source"], text: "INVALID FINDING" }] };
            }
        };
        const budgetPattern = /budget reached/;
        await assert.rejects(() => generateReleaseNotes(config(override, { cwd, maxRequests: 1 })), budgetPattern);
        assert.equal(calls, 1);
        assert.deepEqual(await generateReleaseNotes(config(override, { cwd })), draft);
        assert.equal(rejected, 1);
        const completedCalls = calls;
        assert.deepEqual(await generateReleaseNotes(config(override, { cwd, maxRequests: 1 })), draft);
        assert.equal(calls, completedCalls);
        const directory = join(cwd, ".git/release-notes-cascade");
        const saved = readdirSync(directory).map((name) => readFileSync(join(directory, name), "utf8")).join("\n");
        assert(saved.includes("correct-citations-v1"));
        assert(!saved.includes("wrong-source") && !saved.includes("INVALID FINDING") && !saved.includes("test-secret"));
    }
);


test(
    "persistent citation failures subdivide instead of accepting guessed or stripped citations",
    async () => {
        let rejectedParents = 0;
        const large = { ...context, changes: [{ ...context.changes[0], patch: "public source\n".repeat(1000) }] };
        assert.deepEqual(
            await generateReleaseNotes(
                config(
                    (input) => {
                        if (input.stage === "review" && input.changes[0].patch.length > 8000) {
                            rejectedParents++;
                            const value = model(input);
                            return { ...value, findings: [{ ...value.findings[0], evidenceIds: ["wrong-source"] }] };
                        }
                    },
                    { context: large }
                )
            ),
            draft
        );
        assert.equal(rejectedParents, 2);
    }
);


test(
    "persistent invalid citations on a minimum excerpt stop after one correction",
    async () => {
        let attempts = 0;
        const invalidPattern = /invalid source or commit citations after automatic correction/;
        await assert.rejects(
            () => generateReleaseNotes(
                config(
                    (input) => {
                        attempts++;
                        const value = model(input);
                        return { ...value, findings: [{ ...value.findings[0], evidenceIds: ["wrong-source"] }] };
                    }
                )
            ),
            invalidPattern
        );
        assert.equal(attempts, 2);
    }
);
