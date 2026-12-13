import assert from "node:assert/strict";
import Ajv from "ajv";
import { releaseReviewCheckpoint } from "./release-notes-checkpoints.mjs";
import { requestReleaseReview } from "./release-notes-request.mjs";
import { findingsEvidence, findingsRequest, validateFindings } from "./release-notes-findings.mjs";
import { verifyReleaseClaims } from "./release-notes-claim-review.mjs";
import { releaseHistoryIndex, reviewCommitIds } from "./release-notes-history.mjs";


const contextLimit = 120_000;


function validatedCheckpoint(checkpoint, request, validate) {
    const saved = checkpoint.read(request);
    if (!saved || !new Ajv().validate(request.contract.schema, saved))
        return undefined;

    try {
        validate(saved);
        return saved;
    } catch {
        return undefined;
    }
}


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


function reviewRunner(options, history) {
    const { commits, cwd, print = console.log, maxRequests = 100 } = options;
    assert(Number.isSafeInteger(maxRequests) && maxRequests > 0, "Release review request budget must be a positive integer.");
    const checkpoint = releaseReviewCheckpoint(cwd, options.model);
    const historyIndex = releaseHistoryIndex(history);
    let requests = 0;
    return async (input, contract, validate = () => undefined) => {
        const allowedCommitIds = reviewCommitIds(input, commits, historyIndex);
        const request = { input: { ...input, allowedCommitIds }, contract };
        assert(JSON.stringify(request.input).length <= 200_000, "Release review request exceeds its input limit.");
        const validateResult = (result) => {
            if (result.findings)
                assert(result.findings.every((finding) => finding.commits.every((id) => allowedCommitIds.includes(id))),
                    "Release review cited a commit outside the supplied evidence.");

            validate(result);
        };
        const saved = validatedCheckpoint(checkpoint, request, validateResult);
        if (saved) {
            print(`Release review: reused ${input.stage} checkpoint.`);
            return saved;
        }

        assert(requests < maxRequests,
            "Release review request budget reached. Completed reviews were saved; rerun the same command to continue automatically.");
        requests++;
        print(`Release review: ${input.stage} (${requests}/${maxRequests} requests this run).`);
        const result = await requestReleaseReview(request.input, contract, options);
        validateResult(result);
        checkpoint.write(request, result);
        return result;
    };
}


async function reviewGroups(groups, run, commits) {
    const results = [];
    for (let index = 0; index < groups.length; index += 3) {
        const completed = await Promise.allSettled(groups.slice(index, index + 3).map(async (group) => {
            const evidenceIds = group.changes ? group.changes.map((change) => change.id) : findingsEvidence(group.findings);
            const securityEvidenceIds = findingsEvidence(group.findings ?? [], "security");
            const uncertainFindings = (group.findings ?? []).filter((finding) => finding.kind === "uncertain" || finding.uncertainty);
            const uncertainEvidenceIds = findingsEvidence(uncertainFindings);
            return run(group, findingsRequest(), (result) => validateFindings(result,
                { evidenceIds, commits, securityEvidenceIds, uncertainEvidenceIds }));
        }));
        for (const result of completed) {
            if (result.status === "rejected")
                throw result.reason;

            results.push(...result.value.findings);
        }
    }

    return results;
}


async function consolidate(findings, metadata, run, commits) {
    let current = findings;
    for (let level = 1; level <= 8; level++) {
        const groups = boundedGroups(current, { ...metadata, stage: "consolidate", level }, "findings");
        const merged = await reviewGroups(groups, run, commits);
        if (JSON.stringify({ ...metadata, findings: merged }).length <= contextLimit)
            return merged;

        assert(JSON.stringify(merged).length < JSON.stringify(current).length,
            "Release findings could not be compacted further. Completed reviews were saved; retry preparation.");
        current = merged;
    }

    throw new Error("Release review reached its consolidation depth limit. Completed reviews were saved; retry preparation.");
}


function synthesisContract(draftContract) {
    return { name: "release_synthesis", instructions: `${draftContract.instructions}\n` +
        "Use reviewed findings to draft notes. Cite exact supporting source evidence IDs for each entry, separately from commit IDs. " +
        "Do not promote unresolved uncertainty into a claim. Include every supported security fix. Do not cite internal findings as benefits.",
    schema: {
        type: "object", additionalProperties: false, required: ["draft", "entryEvidence", "securityEvidenceIds"],
        properties: {
            draft: draftContract.schema,
            entryEvidence: { type: "array", items: { type: "array", minItems: 1, items: { type: "string" } } },
            securityEvidenceIds: { type: "array", items: { type: "string" } },
        },
    } };
}


export async function cascadeReleaseReview(context, batches, draftContract, options) {
    const { history, previousTag, version, previousCommit, sourceCommit } = context;
    const metadata = { previousTag, version, previousCommit, sourceCommit };
    const run = reviewRunner(options, history);
    const leaves = batches.map((batch) => ({ ...batch, stage: "review" }));
    const findings = await reviewGroups(leaves, run, options.commits);
    const merged = await consolidate(findings, metadata, run, options.commits);
    const evidence = batches.flatMap((batch) => batch.changes);
    return synthesizeVerifiedDraft({ metadata, history, evidence, findings: merged }, { run, draftContract, options });
}


async function synthesizeVerifiedDraft(material, { run, draftContract, options }) {
    const { metadata, findings, evidence } = material;
    const allowed = new Set(evidence.map((item) => item.id));
    let claimFeedback = "";
    for (let attempt = 0; attempt < 2; attempt++) {
        const synthesis = await run({ ...metadata, stage: "synthesize", findings, claimFeedback }, synthesisContract(draftContract), (result) => {
            options.validateDraft(result.draft);
            assert(result.entryEvidence.length === result.draft.entries.length, "Release synthesis omitted entry evidence.");
            const ids = [...result.entryEvidence.flat(), ...result.securityEvidenceIds];
            assert(ids.every((id) => allowed.has(id)), "Release synthesis cited unknown source evidence.");
            const visible = findings.some((finding) => ["change", "bugFix", "security"].includes(finding.kind) && !finding.uncertainty);
            assert(!visible || !result.draft.maintenanceOnly, "Release synthesis discarded visible findings as maintenance-only.");
            if (findings.some((finding) => finding.kind === "security"))
                assert(result.draft.security, "Release synthesis dropped security findings.");
        });
        try {
            await verifyReleaseClaims(synthesis, { ...material, run });
            return synthesis.draft;
        } catch (error) {
            if (!error.message.startsWith("Release claim needs targeted review:") || attempt === 1)
                throw error;

            claimFeedback = error.message;
        }
    }
}
