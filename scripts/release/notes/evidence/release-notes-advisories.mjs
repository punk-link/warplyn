import advisories from "./dependency-advisories.json" with { type: "json" };
import { isReleaseEvidencePath } from "./release-notes-evidence-policy.mjs";


function changedVersion(lines, prefix, dependency, version) {
    const field = `"${dependency}": "${version}"`;
    return lines.some(
        (line) => {
            const value = line.slice(1).trim();
            return line.startsWith(prefix) && (value === field || value === `${field},`);
        }
    );
}


export function dependencyFindings(evidence, commits) {
    const findings = [];
    for (const record of advisories) {
        if (!commits.includes(record.commit))
            continue;

        const source = evidence.find((item) => item.path === record.manifest && item.section === "patch" && item.parts === 1);
        if (!source)
            continue;

        const lines = source.patch.split("\n");
        if (!changedVersion(lines, "-", record.dependency, record.before) || !changedVersion(lines, "+", record.dependency, record.after))
            continue;

        findings.push(
            {
                kind: "security",
                text: `${record.advisory} ${record.impact}`,
                commits: [record.commit],
                evidenceIds: [source.id],
                uncertainty: ""
            }
        );
    }

    return findings;
}


function usageEvidence(record, previousSource) {
    if (!previousSource)
        return undefined;

    const excerpts = {};
    for (const [path, terms] of Object.entries(record.usage)) {
        if (!isReleaseEvidencePath(path) || !path.startsWith("packages/") || path.includes(".."))
            continue;

        const lines = previousSource(path).split("\n");
        excerpts[path] = lines.filter((line) => terms.some((term) => line.includes(term))).join("\n").slice(0, 3000);
    }

    return excerpts;
}


export function attachAdvisories(evidence, findings, previousSource) {
    return evidence.map(
        (item) => {
            const matches = findings.filter((finding) => finding.evidenceIds.includes(item.id));
            if (!matches.length)
                return item;

            const advisory = matches.map((finding) => finding.text).join("\n");
            const previousUsage = advisories.filter((record) => matches.some((finding) => finding.commits.includes(record.commit)))
                .map((record) => usageEvidence(record, previousSource));

            return { ...item, advisory, previousUsage };
        }
    );
}
