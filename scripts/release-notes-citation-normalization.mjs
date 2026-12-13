function unique(ids) {
    return [...new Set(ids)];
}


export function normalizeReleaseCitations(result) {
    const normalized = structuredClone(result);
    if (normalized.findings)
        for (const finding of normalized.findings) {
            finding.commits = unique(finding.commits);
            finding.evidenceIds = unique(finding.evidenceIds);
        }

    if (normalized.draft) {
        for (const entry of normalized.draft.entries)
            entry.commits = unique(entry.commits);

        normalized.draft.securityCommits = unique(normalized.draft.securityCommits);
        normalized.entryEvidence = normalized.entryEvidence.map(unique);
        normalized.securityEvidenceIds = unique(normalized.securityEvidenceIds);
    }

    return normalized;
}
