// @vitest-environment node
import { expect, it } from "vitest";
import { isUsableSelectionRange } from "../../../../../src/workspace/state/assistant/selection/assistant-selection.js";


it.each(
    [
        ["", 0, 0],
        ["text", 2, 2],
        ["text", -1, 2],
        ["text", 0, 5],
        ["text", 0.5, 2],
        ["text", 0, NaN],
        ["   ", 0, 3],
        ["a🙂b", 1, 2],
        ["a🙂b", 2, 3],
    ]
)(
    "rejects invalid selection %j from %s to %s",
    (content, startOffset, endOffset) => {
        expect(isUsableSelectionRange(content as string, { startOffset: startOffset as number, endOffset: endOffset as number })).toBe(false);
    }
);


it(
    "accepts a Unicode range without splitting characters",
    () => {
        expect(isUsableSelectionRange("a🙂b", { startOffset: 1, endOffset: 3 })).toBe(true);
    }
);
