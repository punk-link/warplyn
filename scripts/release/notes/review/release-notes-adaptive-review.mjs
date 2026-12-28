import { ReleaseReviewIncompleteError } from "../generation/release-notes-incomplete-error.mjs";
import { findingsEvidence, findingsRequest, validateFindings } from "./release-notes-findings.mjs";


function splitChunk(chunk) {
    if (chunk.patch.length <= 1024)
        return [];

    const middle = Math.floor(chunk.patch.length / 2);
    const line = chunk.patch.lastIndexOf("\n", middle);
    let boundary = line > middle / 2 ? line + 1 : middle;
    const preceding = chunk.patch.charCodeAt(boundary - 1);
    const following = chunk.patch.charCodeAt(boundary);
    if (preceding >= 0xD800 && preceding <= 0xDBFF && following >= 0xDC00 && following <= 0xDFFF)
        boundary--;

    const start = chunk.excerpt?.start ?? 0;
    const total = chunk.excerpt?.total ?? chunk.patch.length;

    return [[0, boundary], [boundary, chunk.patch.length]].map(
        ([from, to]) => ({
            ...chunk,
            patch: chunk.patch.slice(from, to),
            excerpt: { start: start + from, end: start + to, total }
        })
    );
}


function smallerGroups(group, depth) {
    if (depth >= 12)
        return [];

    const key = group.changes ? "changes" : "findings";
    const items = group[key];
    if (items.length > 1) {
        const middle = Math.ceil(items.length / 2);
        return [items.slice(0, middle), items.slice(middle)].map((half) => ({ ...group, [key]: half }));
    }

    if (key === "changes" && items.length === 1)
        return splitChunk(items[0]).map((chunk) => ({ ...group, changes: [chunk] }));

    return [];
}


function validateGroup(result, group, commits) {
    const evidenceIds = group.changes ? group.changes.map((change) => change.id) : findingsEvidence(group.findings);
    const securityEvidenceIds = findingsEvidence(group.findings ?? [], "security");
    const uncertain = (group.findings ?? []).filter((finding) => finding.kind === "uncertain" || finding.uncertainty);
    validateFindings(result, { evidenceIds, commits, securityEvidenceIds, uncertainEvidenceIds: findingsEvidence(uncertain) });
}


export async function reviewReleaseGroup(group, options, depth = 0) {
    if (group.findings?.length === 1)
        return { complete: true, findings: group.findings };

    const children = smallerGroups(group, depth);
    try {
        return await options.run(
            group,
            findingsRequest(),
            (result) => validateGroup(result, group, options.commits),
            { subdivide: children.length > 0 }
        );
    } catch (error) {
        if (!(error instanceof ReleaseReviewIncompleteError))
            throw error;

        if (!children.length) {
            const scope = group.changes?.[0]?.path ?? group.stage;
            throw new Error(
                `Release reviewer could not finish the reduced ${scope} review after automatic subdivision. ` +
                "Completed reviews were saved; retry to resume. No partial findings or release notes were accepted.",
                { cause: error }
            );
        }
    }

    if (options.progress)
        options.progress.split();
    else
        options.print(`Release review: subdividing incomplete ${group.stage} batch at depth ${depth + 1}.`);

    const findings = [];
    for (const child of children) {
        const result = await reviewReleaseGroup(child, options, depth + 1);
        findings.push(...result.findings);
    }

    return { complete: true, findings };
}
