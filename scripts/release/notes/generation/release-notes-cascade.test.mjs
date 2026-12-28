import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { defaultReviewBudget, generateReleaseNotes } from "./generate-release-notes.mjs";
import { releaseContextBatches } from "./release-notes-batches.mjs";
import { git } from "../evidence/release-notes-range.mjs";


// Product scenarios: application.release-summary-evidence
const draft = {
    maintenanceOnly: false,
    security: false,
    securityReason: "",
    securityCommits: [],
    entries: [{ text: "Recover Drafts after restarting.", commits: ["abc"], bugFix: true }]
};
const supported = { supported: true, contradicted: false, shippedBugFix: true, securityFix: true, reason: "Source establishes this change." };
const context = {
    previousTag: "v1.0.0",
    previousCommit: "baseline",
    sourceCommit: "source",
    version: "1.0.1",
    changes: [{ path: "packages/web/src/recovery.ts", patch: "source evidence\n".repeat(15_000) }]
};


function response(result) {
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


function findings(input, kind = "bugFix") {
    if (input.stage === "consolidate")
        return { complete: true, findings: [{ ...input.findings[0], evidenceIds: [...new Set(input.findings.flatMap((item) => item.evidenceIds))] }] };

    return {
        complete: true,
        findings: input.changes.map(
            (change) => ({
                kind,
                text: "Draft recovery now works after restart.",
                commits: ["abc"],
                evidenceIds: [change.id],
                uncertainty: ""
            })
        )
    };
}


function synthesis(input, value = draft) {
    const ids = [...new Set(input.findings.flatMap((finding) => finding.evidenceIds))];
    return { draft: value, entryEvidence: value.entries.map(() => ids), securityEvidenceIds: value.security ? ids : [] };
}


function transport(override = () => undefined) {
    return async (_url, options) => {
        const request = JSON.parse(options.body);
        const input = JSON.parse(request.input);
        assert.equal(request.store, false);
        assert(request.input.length <= 200_000);
        const custom = override(input, request);
        if (custom !== undefined)
            return response(custom);

        if (input.stage === "synthesize")
            return response(synthesis(input));

        return response(input.stage === "verify" ? supported : findings(input));
    };
}


function options(extra = {}) {
    return { apiKey: "test-secret", model: "test-model", commits: ["abc"], context, print: () => undefined, fetchResponse: transport(), ...extra };
}


function repository(t) {
    const cwd = mkdtempSync(join(tmpdir(), "warplyn-cascade-test-"));
    t.after(() => rmSync(cwd, { recursive: true, force: true }));
    git(["init", "--initial-branch=main"], cwd);

    return cwd;
}


test(
    "large diffs, long lines, history, and uncommitted patches split losslessly into bounded stable evidence",
    () => {
        const patch = "diff --git a/source b/source\n@@ -1 +1 @@\n" + "\t\"\\😀".repeat(100_000);
        const input = { ...context, history: "abc Feature\n".repeat(25_000), changes: [{ path: "source", patch, uncommittedPatch: patch }] };
        const batches = releaseContextBatches(input);
        assert.deepEqual(batches, releaseContextBatches(input));
        assert(batches.every((batch) => JSON.stringify(batch).length <= 120_000));
        const chunks = batches.flatMap((batch) => batch.changes);
        for (const section of ["patch", "uncommittedPatch"])
            assert.equal(chunks.filter((chunk) => chunk.path === "source" && chunk.section === section).map((chunk) => chunk.patch).join(""), patch);

        assert.equal(chunks.filter((chunk) => chunk.path === "(commit history)").map((chunk) => chunk.patch).join(""), input.history);
        assert.equal(new Set(chunks.map((chunk) => chunk.id)).size, chunks.length);
    }
);


test(
    "cascade reviews every chunk before synthesis and rechecks claims against original source",
    async () => {
        const seen = new Set();
        const stages = [];
        const result = await generateReleaseNotes(
            options(
                {
                    fetchResponse: transport(
                        (input) => {
                            stages.push(input.stage);
                            if (input.stage === "review")
                                input.changes.forEach((change) => seen.add(change.id));

                            if (input.stage === "verify") {
                                assert(input.changes.some((change) => change.patch.includes("source evidence")));
                                assert.equal(input.claim.text, draft.entries[0].text);
                            }
                        }
                    )
                }
            )
        );
        assert.deepEqual(result, draft);
        assert.deepEqual([...seen], releaseContextBatches(context).flatMap((batch) => batch.changes.map((chunk) => chunk.id)));
        assert(!stages.includes("consolidate") && stages.includes("synthesize") && stages.includes("verify"));
    }
);


test(
    "refactoring alone needs only validated source reviews and produces no changelist entries",
    async () => {
        const reviewed = [];
        const fetchResponse = transport(
            (input) => {
                assert.equal(input.stage, "review");
                reviewed.push(...input.changes.map((change) => change.id));
                return findings(input, "internal");
            }
        );
        const result = await generateReleaseNotes(options({ fetchResponse }));
        assert.deepEqual(reviewed, releaseContextBatches(context).flatMap((batch) => batch.changes.map((chunk) => chunk.id)));
        assert.deepEqual(result, { ...draft, maintenanceOnly: true, entries: [] });
    }
);


test(
    "internal findings cannot enter consolidation or wording alongside fixes in the same commit",
    async () => {
        const stages = new Set();
        const fetchResponse = transport(
            (input) => {
                stages.add(input.stage);
                if (input.stage === "review") {
                    const result = findings(input);
                    result.findings.push({ ...result.findings[0], kind: "internal", text: "Moved modules." });
                    return result;
                }

                if (input.findings)
                    assert(input.findings.every((finding) => finding.kind === "bugFix"));

                if (input.stage === "consolidate") {
                    const result = findings(input);
                    result.findings.push({ ...result.findings[0], kind: "internal", text: "Renamed files." });
                    return result;
                }
            }
        );
        assert.deepEqual(await generateReleaseNotes(options({ fetchResponse })), draft);
        assert.deepEqual([...stages], ["review", "synthesize", "verify"]);
    }
);


test(
    "large reviews shortlist highlights in one bounded synthesis without recursive consolidation",
    async () => {
        const large = { ...context, changes: [{ path: "source", patch: "x".repeat(2_100_000) }] };
        let drafts = 0;
        const value = await generateReleaseNotes(
            options(
                {
                    context: large,
                    fetchResponse: transport(
                        (input) => {
                            if (input.stage === "review") {
                                const review = findings(input);
                                return {
                                    ...review,
                                    findings: review.findings.flatMap(
                                        (finding) =>
                                            Array.from({ length: 60 }, () => ({ ...finding, text: "Distinct evidence ".repeat(80) }))
                                    )
                                };
                            }

                            assert.notEqual(input.stage, "consolidate");
                            if (input.stage === "synthesize") {
                                drafts++;
                                assert(JSON.stringify(input.findings).length <= 120_000);
                                assert.equal(new Set(input.findings.flatMap((item) => item.evidenceIds)).size, input.findings.length);
                            }
                        }
                    )
                }
            )
        );
        assert.deepEqual(value, draft);
        assert.equal(drafts, 1);
    }
);


test(
    "a documented dependency fix survives internal classification and is checked against its manifest and advisory",
    async () => {
        const commit = "ab5b5ac5584f30a04dd77ee09590d7f618b12f55";
        const changes = [
            { path: "package.json", patch: '-    "parse5": "8.0.1",\n+    "parse5": "8.1.1",' },
            { path: "product-model/areas/settings.json", patch: '[{"before":null,"after":{"title":"Settings"}}]' }
        ];
        const secure = {
            ...draft,
            entries: [{ text: "Fixed HTML imports.", commits: [commit], bugFix: true }],
            security: true,
            securityCommits: [commit],
            securityReason: "Fixed a parser denial of service."
        };
        const fetchResponse = transport(
            (input) => {
                if (input.stage === "review")
                    return findings(input, "internal");

                if (input.stage === "synthesize") {
                    assert.deepEqual(input.requiredSecurityEvidenceIds, ["E1"]);
                    assert.deepEqual(input.productChanges, [changes[1].patch]);
                    return synthesis(input, secure);
                }

                assert(input.changes[0].advisory.includes("GHSA-wp8c-jm64-5g84"));
                assert(Object.values(input.changes[0].previousUsage[0]).includes("parse5"));
            }
        );
        const previousSource = () => "parse5\nnot relevant";
        const config = options({ context: { ...context, changes }, commits: ["abc", commit], fetchResponse, previousSource });
        assert.deepEqual(await generateReleaseNotes(config), secure);
        assert((await generateReleaseNotes({ ...config, commits: ["abc"] })).maintenanceOnly);
        changes[0].patch = changes[0].patch.replace("8.1.1", "8.0.2");
        assert((await generateReleaseNotes(config)).maintenanceOnly);
    }
);


test(
    "tentative hardening is checked against source before wording and cannot force a false security release",
    async () => {
        const stages = [];
        const fetchResponse = transport(
            (input) => {
                stages.push(input.stage);
                if (input.stage === "review") {
                    const result = findings(input);
                    result.findings[0].kind = "security";
                    result.findings[0].uncertainty = "Previous behavior is unknown.";

                    return result;
                }

                if (input.stage === "consolidate")
                    return { complete: true, findings: input.findings };

                if (input.claim?.uncertainty)
                    return { ...supported, securityFix: false };

                if (input.stage === "synthesize") {
                    assert.deepEqual(input.requiredSecurityEvidenceIds, []);
                    assert(input.findings.every((finding) => finding.kind === "bugFix"));
                }
            }
        );
        const changes = [{ path: "links.ts", patch: "moved" }, { path: "draft.ts", patch: "fixed" }];
        assert.deepEqual(await generateReleaseNotes(options({ context: { ...context, changes }, fetchResponse })), draft);
        assert.deepEqual(stages, ["review", "verify", "synthesize", "verify"]);
    }
);


test(
    "consolidation cannot turn firm security evidence into an optional candidate by adding uncertainty",
    async () => {
        const fetchResponse = transport(
            (input) => {
                if (input.stage === "review")
                    return findings(input, "security");

                if (input.stage === "consolidate") {
                    const result = findings(input);
                    result.findings[0].uncertainty = "Some context is missing.";
                    return result;
                }

                assert.equal(input.stage, "synthesize");
                assert(input.requiredSecurityEvidenceIds.length > 0);
            }
        );
        const dropped = /Release synthesis dropped security findings/;
        await assert.rejects(() => generateReleaseNotes(options({ fetchResponse })), dropped);
    }
);


test(
    "a tentative vulnerability confirmed by source remains mandatory and history never gets a standalone vote",
    async () => {
        const secure = { ...draft, security: true, securityReason: "Fixes unsafe imports.", securityCommits: ["abc"] };
        let checks = 0;
        const fetchResponse = transport(
            (input) => {
                if (input.stage === "review" || input.stage === "consolidate") {
                    const result = findings(input, "security");
                    for (const item of result.findings)
                        item.uncertainty = "Check the previous version.";

                    return result;
                }

                if (input.stage === "synthesize") {
                    assert(input.requiredSecurityEvidenceIds.includes("E1"));
                    return synthesis(input, secure);
                }

                assert(input.changes.every((item) => item.path !== "(commit history)"));
                checks++;
            }
        );
        const changes = [{ path: "import.ts", patch: "source" }];
        const history = "abc Fix\n" + "import.ts\n".repeat(20_000);
        assert.deepEqual(await generateReleaseNotes(options({ context: { ...context, changes, history }, fetchResponse })), secure);
        assert.equal(checks, 3);
    }
);


test(
    "cascade preserves vulnerability evidence and verifies the security reason separately",
    async () => {
        const secure = { ...draft, security: true, securityReason: "Fixes an Article import vulnerability.", securityCommits: ["abc"] };
        let securityChecked = false;
        const result = await generateReleaseNotes(
            options(
                {
                    fetchResponse: transport(
                        (input) => {
                            if (input.stage === "review" || input.stage === "consolidate")
                                return findings(input, "security");

                            if (input.stage === "synthesize")
                                return synthesis(input, secure);

                            if (input.claim?.security)
                                securityChecked = true;
                        }
                    )
                }
            )
        );
        assert.deepEqual(result, secure);
        assert(securityChecked);
    }
);


test(
    "synthesis omissions are corrected automatically without repeating source review",
    async (t) => {
        const secure = { ...draft, security: true, securityReason: "Fixes an Article import vulnerability.", securityCommits: ["abc"] };
        for (const omission of ["security", "securityEvidence", "entryEvidence", "visible"]) {
            const cwd = repository(t);
            let attempts = 0;
            let reviews = 0;
            let securityChecks = 0;
            const fetchResponse = transport(
                (input) => {
                    if (input.stage === "review" || input.stage === "consolidate") {
                        reviews++;
                        return findings(input, "security");
                    }

                    if (input.stage === "synthesize") {
                        attempts++;
                        assert(input.requiredSecurityEvidenceIds.length > 0);
                        return synthesisWithOmission(input, secure, omission);
                    }

                    if (input.claim?.security)
                        securityChecks++;
                }
            );
            const config = options({ cwd, fetchResponse });
            assert.deepEqual(await generateReleaseNotes(config), secure);
            assert.equal(attempts, 2);
            assert(securityChecks > 0);
            const reviewed = reviews;
            assert.deepEqual(await generateReleaseNotes(config), secure);
            assert.equal(reviews, reviewed);
        }
    }
);


function synthesisWithOmission(input, secure, omission) {
    const result = synthesis(input, secure);
    if (input.claimFeedback) {
        assert(input.claimFeedback.includes("Release synthesis"));
        return result;
    }

    if (omission === "security")
        return synthesis(input);

    if (omission === "securityEvidence")
        return { ...result, securityEvidenceIds: [] };

    if (omission === "entryEvidence")
        return { ...result, entryEvidence: [] };

    return { ...result, draft: { ...secure, maintenanceOnly: true, entries: [] }, entryEvidence: [] };
}


test(
    "a dependency update without vulnerability evidence cannot become a security release",
    async () => {
        const secure = { ...draft, security: true, securityReason: "Fixes an Article import vulnerability.", securityCommits: ["abc"] };
        const targetedPattern = /Release claim needs targeted review: Fixes an Article import vulnerability/;
        await assert.rejects(
            () => generateReleaseNotes(
                options(
                    {
                        fetchResponse: transport(
                            (input) => {
                                if (input.stage === "review" || input.stage === "consolidate")
                                    return findings(input, "security");

                                if (input.stage === "synthesize")
                                    return synthesis(input, secure);

                                if (input.stage === "verify")
                                    return { ...supported, securityFix: false };
                            }
                        )
                    }
                )
            ),
            targetedPattern
        );
    }
);


test(
    "invented evidence and unknown commits stop the cascade",
    async () => {
        for (const mode of ["unknown", "commit"]) {
            await assert.rejects(
                () => generateReleaseNotes(
                    options(
                        {
                            fetchResponse: transport(
                                (input) => {
                                    if (input.stage === "review")
                                        return invalidReviewFindings(findings(input), mode);
                                }
                            )
                        }
                    )
                )
            );
        }
    }
);


for (const kind of ["security", "uncertain"]) {
    test(
        `${kind} evidence reaches synthesis directly without lossy consolidation`,
        async (t) => {
            const expected = kind === "security"
                ? { ...draft, security: true, securityReason: "Fixes an Article import vulnerability.", securityCommits: ["abc"] }
                : draft;
            const ids = new Set();
            let discarded = 0;
            let synthesized = false;
            const fetchResponse = transport(
                (input) => {
                    if (input.stage === "review") {
                        input.changes.forEach((change) => ids.add(change.id));
                        return findings(input, kind);
                    }

                    if (input.stage === "consolidate") {
                        discarded++;
                        return { complete: true, findings: input.findings.map((item) => ({ ...item, kind: "internal" })) };
                    }

                    if (input.stage === "synthesize") {
                        synthesized = true;
                        assert(input.findings.every((item) => item.kind === kind));
                        assert.deepEqual(new Set(input.findings.flatMap((item) => item.evidenceIds)), ids);
                        if (kind === "security")
                            assert.deepEqual(new Set(input.requiredSecurityEvidenceIds), ids);

                        return synthesis(input, expected);
                    }
                }
            );
            const config = options({ cwd: repository(t), fetchResponse });
            assert.deepEqual(await generateReleaseNotes(config), expected);
            assert(discarded === 0 && synthesized);
            const attempts = discarded;
            assert.deepEqual(await generateReleaseNotes(config), expected);
            assert.equal(discarded, attempts);
        }
    );
}


function invalidReviewFindings(result, mode) {
    if (mode === "unknown")
        return { ...result, findings: [{ ...result.findings[0], evidenceIds: ["invented"] }] };

    if (mode === "commit")
        return { ...result, findings: result.findings.map((finding) => ({ ...finding, commits: ["unknown"] })) };

    return undefined;
}


test(
    "only unsupported ordinary suggestions may be omitted after correction and a verified entry must remain",
    async () => {
        const suggestion = { text: "Use the editor toolbar.", commits: ["abc"], bugFix: false };
        for (const mode of ["optional", "bugFix", "security", "contradicted", "empty"]) {
            let attempts = 0;
            const candidate = { ...draft, entries: [{ ...suggestion, bugFix: mode === "bugFix" }, ...draft.entries] };
            if (mode === "security")
                Object.assign(candidate, { security: true, securityReason: "Protect imported files.", securityCommits: ["abc"] });

            if (mode === "empty")
                candidate.entries[1] = { ...suggestion, text: "Open the menu." };

            const fetchResponse = transport(
                (input) => {
                    if (input.stage === "synthesize") {
                        attempts++;
                        if (attempts === 2)
                            assert.deepEqual(input.previousDraft.draft, candidate);

                        return synthesis(input, candidate);
                    }

                    if (input.stage === "verify" && (input.claim.text === suggestion.text || mode === "empty"))
                        return { ...supported, supported: false, contradicted: mode === "contradicted" };
                }
            );
            const result = generateReleaseNotes(options({ fetchResponse }));
            if (mode === "optional")
                assert.deepEqual(await result, draft);
            else
                await assert.rejects(result, mode === "empty" ? noVerifiedEntries : rejectedClaim);

            assert.equal(attempts, 2);
        }
    }
);


const noVerifiedEntries = /No release entries could be verified/;
const rejectedClaim = /Release claim needs targeted review/;


test(
    "contradicted or unshipped claims receive one automatic correction then stop with targeted guidance",
    async () => {
        for (const check of [{ ...supported, contradicted: true, reason: "The preset is disabled." }, { ...supported, shippedBugFix: false }]) {
            let attempts = 0;
            const targetedPattern = /Release claim needs targeted review: Recover Drafts/;
            await assert.rejects(
                () => generateReleaseNotes(
                    options(
                        {
                            fetchResponse: transport(
                                (input) => {
                                    if (input.stage === "synthesize") {
                                        attempts++;
                                        if (attempts === 2)
                                            assert(input.claimFeedback.includes("Recover Drafts"));
                                    }

                                    if (input.stage === "verify")
                                        return check;
                                }
                            )
                        }
                    )
                ),
                targetedPattern
            );
            assert.equal(attempts, 2);
        }
    }
);


test(
    "large comparisons can finish past 100 calls while the default budget stays bounded",
    async () => {
        assert.equal(defaultReviewBudget(1), 100);
        assert.equal(defaultReviewBudget(50), 240);
        assert.equal(defaultReviewBudget(1000), 500);
        const changes = Array.from({ length: 105 }, (_, index) => ({ path: `file-${index}.ts`, patch: "x".repeat(65_000) }));
        let calls = 0;
        const fetchResponse = transport(
            (input) => {
                calls++;
                return findings(input, "internal");
            }
        );
        const result = await generateReleaseNotes(options({ context: { ...context, changes }, fetchResponse }));
        assert(result.maintenanceOnly);
        assert(calls > 100);
    }
);


test(
    "request budgets resume validated checkpoints and invalidate them for changed source, model, or evidence",
    async (t) => {
        const cwd = repository(t);
        let calls = 0;
        const fetchResponse = transport(
            () => {
                calls++;
            }
        );
        const config = options({ cwd, fetchResponse, maxRequests: 2 });
        const budgetPattern = /budget reached.*rerun the same command/;
        await assert.rejects(() => generateReleaseNotes(config), budgetPattern);
        const firstCalls = calls;
        assert.equal(firstCalls, 2);
        assert.deepEqual(await generateReleaseNotes({ ...config, maxRequests: 100 }), draft);
        const completedCalls = calls;
        assert.deepEqual(await generateReleaseNotes({ ...config, maxRequests: 1 }), draft);
        assert.equal(calls, completedCalls);
        const directory = join(cwd, ".git/release-notes-cascade");
        const checkpoints = readdirSync(directory).map((name) => readFileSync(join(directory, name), "utf8")).join("");
        assert(!checkpoints.includes("test-secret") && !checkpoints.includes("source evidence\n"));
        await generateReleaseNotes({ ...config, model: "other-model", maxRequests: 100 });
        assert(calls > completedCalls);
        const modelCalls = calls;
        const reused = [];
        await generateReleaseNotes({ ...config, print: (line) => reused.push(line), context: { ...context, sourceCommit: "changed" }, maxRequests: 100 });
        assert(calls > modelCalls);
        assert.equal(reused.filter((line) => line.includes("reused review")).length, releaseContextBatches(context).length);
        const sourceCalls = calls;
        await generateReleaseNotes(
            {
                ...config,
                context: { ...context, changes: [{ ...context.changes[0], patch: "changed\n".repeat(30_000) }] },
                maxRequests: 100
            }
        );
        assert(calls > sourceCalls);
    }
);


test(
    "malformed local checkpoints are regenerated rather than trusted",
    async (t) => {
        const cwd = repository(t);
        await generateReleaseNotes(options({ cwd }));
        const directory = join(cwd, ".git/release-notes-cascade");
        for (const name of readdirSync(directory))
            writeFileSync(join(directory, name), JSON.stringify({ complete: true, findings: [] }));

        let calls = 0;
        const fetchResponse = transport(
            () => {
                calls++;
            }
        );
        assert.deepEqual(await generateReleaseNotes(options({ cwd, fetchResponse })), draft);
        assert(calls > 0);
    }
);
