const jsonToken = /"(?:[^"\\]|\\.)*"|[{}[\],:]|[^\s"{}[\],:]+/gu;
const hunkHeader = /^@@ .*@@.*\n/mu;
const modeChange = /^(?:old mode|new mode|new file|deleted file)/mu;
const exactRename = /^similarity index 100%$/mu;


function jsonTokens(line) {
    return line.match(jsonToken) ?? [];
}


function formattingOnly(patch) {
    const hunks = patch.split(hunkHeader);
    if (hunks.length < 2 || modeChange.test(hunks[0]))
        return false;

    return hunks.slice(1).every(sameTokens);
}


function sameTokens(hunk) {
    const lines = hunk.split("\n");
    const side = (sign) => lines.filter((line) => line.startsWith(sign) || line.startsWith(" ")).flatMap((line) => jsonTokens(line.slice(1)));

    return JSON.stringify(side("-")) === JSON.stringify(side("+"));
}


function compactChange(change, renameDiff) {
    if (change.workingTree || change.excerpt)
        return change;

    const rename = renameDiff?.(change.path);
    if (typeof rename === "string" && exactRename.test(rename) && !hunkHeader.test(rename))
        return { ...change, patch: rename };

    if (change.parts === 1 && change.path.endsWith(".json") && formattingOnly(change.patch))
        return { ...change, patch: "Formatting only. JSON tokens unchanged." };

    return change;
}


export function compactReviewInput(input, renameDiff) {
    if (input.stage !== "review")
        return input;

    return { ...input, changes: input.changes.map((change) => compactChange(change, renameDiff)) };
}
