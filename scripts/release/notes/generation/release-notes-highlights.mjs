import assert from "node:assert/strict";


const findingsLimit = 120_000;


function priority(finding) {
    if (finding.uncertainty || finding.kind === "uncertain")
        return 0;

    return finding.kind === "bugFix" ? 2 : 1;
}


function batchCandidates(group) {
    const ordinary = group.filter((item) => item.kind !== "security");
    const unique = new Map(ordinary.map((item) => [JSON.stringify(item), item]));

    return [...unique.values()].sort((a, b) => priority(b) - priority(a)).slice(0, 8);
}


export function releaseHighlights(groups, security) {
    const selected = [...security];
    let size = JSON.stringify(selected).length;
    assert(size <= findingsLimit, "Security evidence exceeds the wording input limit. Review security findings before drafting.");

    const candidates = groups.map(batchCandidates);
    for (let rank = 0; rank < 8; rank++) {
        for (const batch of candidates) {
            const item = batch[rank];
            if (!item)
                continue;

            const length = JSON.stringify(item).length + 1;
            if (size + length <= findingsLimit) {
                selected.push(item);
                size += length;
            }
        }
    }

    return selected;
}
