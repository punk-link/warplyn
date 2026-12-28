import assert from "node:assert/strict";
import { attachAdvisories, dependencyFindings } from "../evidence/release-notes-advisories.mjs";
import { resolveSecurityCandidates, validateSynthesisCitations, verifyReleaseClaims } from "../review/release-notes-claim-review.mjs";
import { reviewReleaseGroup } from "../review/release-notes-adaptive-review.mjs";
import { createReleaseReviewRunner } from "../review/release-notes-review-runner.mjs";


const contextLimit = 120_000;


function boundedGroups(items, metadata, key) {
    const groups = [];
    let group = [];
    for (const item of items) {
        if (JSON.stringify({ ...metadata, [key]: [...group, item] }).length > contextLimit) {
            assert(group.length, "A release finding exceeds the review request limit. Retry with a smaller evidence chunk.");
            groups.push({ ...metadata, [key]: group });
            group = [];
        }

        group.push(item);
    }

    if (group.length)
        groups.push({ ...metadata, [key]: group });

    return groups;
}


async function reviewGroups(groups, run, options) {
    const results = [];
    for (let index = 0; index < groups.length; index += 3) {
        const completed = await Promise.allSettled(
            groups.slice(index, index + 3).map(
                (group) => reviewReleaseGroup(
                    group,
                    { run, commits: options.commits, print: options.print, progress: options.progress }
                )
            )
        );
        for (const result of completed) {
            if (result.status === "rejected")
                throw result.reason;

            results.push(...result.value.findings);
        }
    }

    const candidates = results.filter((finding) => finding.kind !== "internal");
    const excluded = results.length - candidates.length;
    if (excluded && options.progress)
        options.progress.count("internal findings excluded", excluded);
    else if (excluded)
        options.print(`Release review: excluded ${excluded} internal findings from release notes.`);

    return candidates;
}


async function consolidate(findings, metadata, run, options) {
    let current = findings;
    for (let level = 1; level <= 8; level++) {
        const groups = boundedGroups(current, { ...metadata, stage: "consolidate", level }, "findings");
        const merged = await reviewGroups(groups, run, options);
        if (JSON.stringify({ ...metadata, findings: merged }).length <= contextLimit)
            return merged;

        assert(
            JSON.stringify(merged).length < JSON.stringify(current).length,
            "Release findings could not be compacted further. Completed reviews were saved; retry preparation."
        );
        current = merged;
    }

    throw new Error("Release review reached its consolidation depth limit. Completed reviews were saved; retry preparation.");
}


function synthesisContract(draftContract) {
    return {
        name: "release_synthesis",
        instructions: `${draftContract.instructions}\n` +
        "Use reviewed findings to draft notes. Cite exact supporting source evidence IDs for each entry, separately from commit IDs. " +
        "Do not promote unresolved uncertainty into a claim. Include every supported security fix. " +
        "Omit relocated or reformatted behavior unless the evidence establishes a change from previousTag. " +
        "Use the before/after productChanges to identify net changes. Prefer these deltas over speculative feature summaries. " +
        "When a finding lacks evidence of prior behavior, omit it unless corroborated by an actual delta. Fewer entries are fine. " +
        "When requiredSecurityEvidenceIds is nonempty, retain security=true and cover those IDs in securityEvidenceIds; " +
        "the vulnerability claim will be verified against original source. Correct every issue in claimFeedback. " +
        "Do not cite internal findings as benefits.",
        schema: {
            type: "object",
            additionalProperties: false,
            required: ["draft", "entryEvidence", "securityEvidenceIds"],
            properties: {
                draft: draftContract.schema,
                entryEvidence: { type: "array", items: { type: "array", minItems: 1, items: { type: "string" } } },
                securityEvidenceIds: { type: "array", items: { type: "string" } },
            },
        }
    };
}


export async function cascadeReleaseReview(context, batches, draftContract, options) {
    const { history, previousTag, version, previousCommit, sourceCommit } = context;
    const metadata = { previousTag, version, previousCommit, sourceCommit };
    const run = createReleaseReviewRunner(options, history);
    const leaves = batches.map((batch) => ({ ...batch, stage: "review" }));
    const findings = await reviewGroups(leaves, run, options);
    const consolidated = await consolidate(findings, metadata, run, options);
    const evidence = batches.flatMap((batch) => batch.changes);
    const material = { metadata, history, evidence, run, renameDiff: options.renameDiff };
    const merged = await resolveSecurityCandidates({ ...material, findings: consolidated }, findings, options);
    const dependencies = dependencyFindings(evidence, options.commits);
    merged.push(...dependencies);
    material.evidence = attachAdvisories(evidence, dependencies, options.previousSource);

    if (!merged.length) {
        const draft = { maintenanceOnly: true, entries: [], security: false, securityReason: "", securityCommits: [] };
        options.validateDraft(draft);
        return draft;
    }

    return synthesizeVerifiedDraft({ ...material, findings: merged }, { run, draftContract, options });
}


async function synthesizeVerifiedDraft(material, { run, draftContract, options }) {
    const { metadata, findings, evidence } = material;
    const allowed = new Set(evidence.map((item) => item.id));
    const requiredSecurityFindings = findings.filter((finding) => finding.kind === "security");
    const requiredSecurityEvidenceIds = [...new Set(requiredSecurityFindings.flatMap((finding) => finding.evidenceIds))];
    const productChanges = productDeltas(evidence);
    let claimFeedback = "";
    let previousDraft;
    for (let attempt = 0; attempt < 2; attempt++) {
        try {
            const input = { ...metadata, stage: "synthesize", findings, requiredSecurityEvidenceIds, productChanges, claimFeedback };
            if (previousDraft)
                includeCorrectionContext(input, previousDraft);

            const synthesis = await run(
                input,
                synthesisContract(draftContract),
                (result) => {
                    validateSynthesisDraft(result.draft, options.validateDraft);
                    assert(result.entryEvidence.length === result.draft.entries.length, "Release synthesis omitted entry evidence.");
                    const ids = [...result.entryEvidence.flat(), ...result.securityEvidenceIds];
                    assert(ids.every((id) => allowed.has(id)), "Release synthesis cited unknown source evidence.");
                    const visible = findings.some((finding) => ["change", "bugFix", "security"].includes(finding.kind) && !finding.uncertainty);
                    assert(!visible || !result.draft.maintenanceOnly, "Release synthesis discarded visible findings as maintenance-only.");
                    if (requiredSecurityFindings.length)
                        assert(result.draft.security, "Release synthesis dropped security findings.");

                    validateSynthesisCitations(result, findings);
                }
            );
            previousDraft = synthesis;

            return await finalizeDraft(synthesis, material, attempt > 0, options);
        } catch (error) {
            const correctable = error.message.startsWith("Release claim needs targeted review:") ||
                error.message.startsWith("Release synthesis ") || error.message === "Ordinary release synthesis contains security evidence.";
            if (!correctable || attempt === 1)
                throw error;

            claimFeedback = error.message;
            options.print("Release review: correcting synthesis against reviewed findings and original evidence.");
        }
    }
}


async function finalizeDraft(synthesis, material, corrected, options) {
    const verified = await verifyReleaseClaims(synthesis, material, corrected);
    options.validateDraft(verified);
    const omitted = synthesis.draft.entries.length - verified.entries.length;
    if (omitted)
        options.print(`Release review: omitted ${omitted} unsupported suggestions after wording correction.`);

    return verified;
}


function includeCorrectionContext(input, previousDraft) {
    if (JSON.stringify(previousDraft).length <= 16_000)
        input.previousDraft = previousDraft;

    input.correction = "Keep supported entries, evidence and commits. Narrow or omit the rejected claim. " +
        "Do not add unrelated replacement features.";
}


function productDeltas(evidence) {
    const changes = [];
    for (const item of evidence) {
        if (!item.path.startsWith("product-model/areas/") || item.patch === "[]" || item.parts !== 1)
            continue;

        if (JSON.stringify([...changes, item.patch]).length <= 24_000)
            changes.push(item.patch);
    }

    return changes;
}


function validateSynthesisDraft(draft, validate) {
    try {
        validate(draft);
    } catch (error) {
        if (!(error instanceof assert.AssertionError))
            throw error;

        throw new Error(`Release synthesis produced an invalid draft: ${error.message}`, { cause: error });
    }
}
