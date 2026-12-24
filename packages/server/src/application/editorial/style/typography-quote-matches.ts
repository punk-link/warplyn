import { NARROW_NO_BREAK_SPACE, NO_BREAK_SPACE, typographyQuotePair, type TypographyDefinition, type TypographyQuotePair } from "@skladno/shared";


interface QuotePatch { start: number; end: number; replacement: string; }


const horizontalSpacePattern = new RegExp(`[ ${NO_BREAK_SPACE}${NARROW_NO_BREAK_SPACE}]`, "u");
const apostrophePattern = /['‘’]/u;
const letterOrNumberPattern = /[\p{L}\p{N}]/u;
const numberPattern = /[\p{N}]/u;
const quotationMarks = /["“”„‟‚‛«»‹›‘’'「」『』]/gu;


const closingQuotes: Record<string, string> = {
    '"': '"',
    "“": "”",
    "«": "»",
    "‘": "’",
    "'": "'",
    "„": "“",
    "‚": "‘",
    "»": "«",
    "‹": "›",
    "›": "‹",
    "「": "」",
    "『": "』",
};


function quotePatches(text: string, start: number, end: number, pair: TypographyQuotePair): QuotePatch[] {
    let innerStart = start + 1;
    let innerEnd = end;
    while (innerStart < innerEnd && horizontalSpacePattern.test(text[innerStart]!))
        innerStart++;

    while (innerEnd > innerStart && horizontalSpacePattern.test(text[innerEnd - 1]!))
        innerEnd--;

    return [
        { start, end: innerStart, replacement: pair.open + (pair.space ?? "") },
        { start: innerEnd, end: end + 1, replacement: (pair.space ?? "") + pair.close },
    ];
}


function quoteRole(text: string, index: number, closing: string | undefined, pairs: Record<string, string>): "open" | "close" | "skip" {
    const mark = text[index]!;
    if (isApostropheBetweenLetters(text, index, mark))
        return "skip";

    if (numberPattern.test(text[index - 1] ?? ""))
        return "skip";

    if (mark === closing)
        return "close";

    if (pairs[mark] && !letterOrNumberPattern.test(text[index - 1] ?? ""))
        return "open";

    return "skip";
}


function isApostropheBetweenLetters(text: string, index: number, mark: string): boolean {
    return apostrophePattern.test(mark) && letterOrNumberPattern.test(text[index - 1] ?? "") &&
        letterOrNumberPattern.test(text[index + 1] ?? "");
}


function processQuotationMatch(
    text: string,
    index: number,
    mark: string,
    definition: Extract<TypographyDefinition, { kind: "quotes" }>,
    pairs: Record<string, string>,
    stack: { index: number; closing: string; depth: number }[],
    patches: QuotePatch[],
): number {
    const current = stack.at(-1);
    const role = quoteRole(text, index, current?.closing, pairs);
    if (role === "open") {
        stack.push({ index, closing: pairs[mark]!, depth: stack.length });
        return 0;
    }

    if (role === "close" && current) {
        stack.pop();
        const pair = typographyQuotePair(current.depth % 2 === 0 ? definition.outer : definition.nested);
        patches.push(...quotePatches(text, current.index, index, pair));

        return 0;
    }

    return apostrophePattern.test(mark) ? 0 : 1;
}


export function typographyQuoteMatches(
    text: string,
    definition: Extract<TypographyDefinition, { kind: "quotes" }>,
): { patches: QuotePatch[]; skipped: number } {
    const stack: { index: number; closing: string; depth: number }[] = [];
    const patches: QuotePatch[] = [];
    let skipped = 0;
    const outer = typographyQuotePair(definition.outer);
    const nested = typographyQuotePair(definition.nested);
    const sourcePairs = { ...closingQuotes, [outer.open]: outer.close, [nested.open]: nested.close };

    for (const match of text.matchAll(quotationMarks)) {
        skipped += processQuotationMatch(text, match.index, match[0], definition, sourcePairs, stack, patches);
    }

    const firstUnmatchedQuoteIndex = stack[0]?.index;
    const safePatches = patches.filter((patch) => firstUnmatchedQuoteIndex === undefined || patch.start < firstUnmatchedQuoteIndex);

    return { patches: safePatches, skipped: skipped + stack.length };
}
