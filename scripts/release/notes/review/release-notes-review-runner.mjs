import assert from "node:assert/strict";
import { compactReviewInput } from "../evidence/release-notes-mechanical.mjs";
import Ajv from "ajv";
import { releaseReviewCheckpoint } from "../generation/release-notes-checkpoints.mjs";
import { requestReleaseReview } from "../generation/release-notes-request.mjs";
import { releaseHistoryIndex, reviewCommitIds } from "../evidence/release-notes-history.mjs";
import { ReleaseReviewIncompleteError } from "../generation/release-notes-incomplete-error.mjs";
import { ReleaseNotesCitationError } from "../evidence/release-notes-citation-error.mjs";
import { releaseCitationContract } from "../evidence/release-notes-citation-contract.mjs";
import { normalizeReleaseCitations } from "../evidence/release-notes-citation-normalization.mjs";


const citationCorrection = "Regenerate the review from the supplied evidence. Copy evidence IDs exactly from allowedEvidenceIds and " +
    "commit IDs exactly from allowedCommitIds. File paths, invented IDs and IDs from other batches are invalid. Do not reuse the rejected findings.";


function validatedCheckpoint(saved, request, validate) {
    if (!saved || !new Ajv().validate(request.contract.schema, saved))
        return undefined;

    try {
        const normalized = normalizeReleaseCitations(saved);
        validate(normalized);
        return normalized;
    } catch {
        return undefined;
    }
}


function validateScopedResult(result, allowedCommitIds, validate) {
    validate(result);
    if (result.findings && !result.findings.every((finding) => finding.commits.every((id) => allowedCommitIds.includes(id))))
        throw new ReleaseNotesCitationError();
}


async function recoverReviewFailure(error, attempt, session) {
    const { input, contract, validate, policy, request } = attempt;
    if (error instanceof ReleaseNotesCitationError && !input.citationCorrection) {
        session.checkpoint.write(request, { checkpoint: "correct-citations-v1" });
        session.print(`Release review: correcting invalid ${input.stage} citations.`);
        return retryCitations(input, contract, validate, policy, session);
    }

    const incomplete = error instanceof ReleaseReviewIncompleteError || error instanceof ReleaseNotesCitationError;
    if (policy.subdivide && incomplete) {
        session.checkpoint.write(request, { checkpoint: "subdivide-v1" });
        throw new ReleaseReviewIncompleteError();
    }

    throw error;
}


function retryCitations(input, contract, validate, policy, session) {
    const guidance = input.stage === "synthesize"
        ? citationCorrection + " Each entry commit must appear in a finding citing that entry's evidence IDs. " +
            "Apply the same rule to securityCommits and securityEvidenceIds. Check each claim separately."
        : citationCorrection;

    return runReviewRequest({ ...input, citationCorrection: guidance }, contract, validate, policy, session);
}


async function runReviewRequest(input, contract, validate, policy, session) {
    const allowedCommitIds = reviewCommitIds(input, session.commits, session.historyIndex);
    const original = releaseCitationContract({ ...input, allowedCommitIds }, contract);
    const request = { ...original, input: compactReviewInput(original.input, session.renameDiff) };
    assert(JSON.stringify(request.input).length <= 200_000, "Release review request exceeds its input limit.");
    const validateResult = (result) => validateScopedResult(result, allowedCommitIds, validate);
    const prior = session.checkpoint.read(request) ?? session.checkpoint.read(original);
    if (prior?.checkpoint === "correct-citations-v1" && !input.citationCorrection)
        return retryCitations(input, contract, validate, policy, session);

    if (policy.subdivide && prior?.checkpoint === "subdivide-v1")
        throw new ReleaseReviewIncompleteError();

    const saved = validatedCheckpoint(prior, request, validateResult);
    if (saved) {
        session.report(input.stage, true);
        return saved;
    }

    try {
        return await executeReviewRequest(session, request, validateResult);
    } catch (error) {
        return recoverReviewFailure(error, { input, contract, validate, policy, request }, session);
    }
}


async function executeReviewRequest(session, request, validateResult) {
    const result = normalizeReleaseCitations(await session.execute(request));
    validateResult(result);
    session.checkpoint.write(request, result);

    return result;
}


export function createReleaseReviewRunner(options, history) {
    const { commits, cwd, print = console.log, progress, maxRequests = 100 } = options;
    assert(Number.isSafeInteger(maxRequests) && maxRequests > 0, "Release review request budget must be a positive integer.");
    let requests = 0;
    let reused = 0;
    const report = (stage, saved) => {
        if (saved)
            reused++;

        const counts = `${requests}/${maxRequests} requests | ${reused} reused`;
        if (progress)
            progress.update(stage, counts);
        else
            print(saved ? `Release review: reused ${stage} checkpoint.` : `Release review: ${stage} (${requests}/${maxRequests} requests this run).`);
    };
    const session = {
        commits,
        print,
        report,
        checkpoint: releaseReviewCheckpoint(cwd, options.model, commits),
        renameDiff: options.renameDiff,
        historyIndex: releaseHistoryIndex(history),
        execute: async (request) => {
            assert(
                requests < maxRequests,
                "Release review request budget reached. Completed reviews were saved; rerun the same command to continue automatically."
            );
            requests++;
            report(request.input.stage, false);

            return requestReleaseReview(request.input, request.contract, options);
        }
    };

    return (input, contract, validate = () => undefined, policy = {}) => runReviewRequest(input, contract, validate, policy, session);
}
