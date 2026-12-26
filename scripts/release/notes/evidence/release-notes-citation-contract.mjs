import { findingsEvidence } from "../review/release-notes-findings.mjs";


function citationItems(ids, empty) {
    const choices = ids.length ? [...new Set(ids)] : [empty];
    if (choices.length <= 200)
        return { type: "string", enum: choices };

    return { type: "string", pattern: `^(?:${choices.map((id) => RegExp.escape(id)).join("|")})$` };
}


export function releaseCitationContract(input, contract) {
    const schema = structuredClone(contract.schema);
    const evidenceIds = input.changes ? input.changes.map((change) => change.id) : findingsEvidence(input.findings ?? []);
    const evidence = citationItems(evidenceIds, "no-source-evidence");
    const commits = citationItems(input.allowedCommitIds, "no-commits-in-range");
    if (schema.properties.findings) {
        const properties = schema.properties.findings.items.properties;
        properties.evidenceIds.items = evidence;
        properties.commits.items = commits;
    }

    if (schema.properties.draft) {
        schema.properties.entryEvidence.items.items = evidence;
        schema.properties.securityEvidenceIds.items = evidence;
        schema.properties.draft.properties.entries.items.properties.commits.items = commits;
        schema.properties.draft.properties.securityCommits.items = commits;
    }

    return { input: { ...input, allowedEvidenceIds: [...new Set(evidenceIds)] }, contract: { ...contract, schema } };
}
