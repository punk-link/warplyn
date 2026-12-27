import { createHash } from "node:crypto";
import type { EvaluationCheck } from "../../contracts/evaluation-check.js";
import type { EditorialWritingScenario } from "../scenarios/editorial-evaluation-scenarios.js";


const numberPattern = /\b\d+(?:[.,]\d+)?\b/gu;
const markdownLinkPattern = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gu;
const markdownCharactersPattern = /[`*_~]/gu;
const markdownHeadingPrefixPattern = /^\s{0,3}#{1,6}\s+/gmu;
const markdownListPrefixPattern = /^\s*(?:[-+*]|\d+[.)])\s+/gmu;
const markdownEscapePattern = /[.*+?^${}()|[\]\\]/gu;
const markdownLineBreakPattern = /\r\n/gu;
const codeFencePattern = /^\s*(```+|~~~+)\s*([\w+-]*)/u;
const headingPattern = /^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/u;
const inlineCodePattern = /`[^`]+`/gu;
const strongEmphasisPattern = /\*\*[^*]+\*\*|__[^_]+__/gu;
const emphasisPattern = /(?<!\*)\*[^*]+\*(?!\*)|(?<!_)_[^_]+_(?!_)/gu;
const strikethroughPattern = /~~[^~]+~~/gu;
const listItemPattern = /^(\s*)([-+*]|\d+[.)])\s+/u;
const orderedListMarkerPattern = /^\d/u;
const listIndentationPattern = /\t/gu;
const tableSeparatorCellPattern = /^\s*:?-{3,}:?\s*$/u;


interface EditorialWritingEvidence {
    completed: boolean;
    text: string;
    assistantModelCalls: number;
    editorialModelCalls: number;
    sourceIncluded: boolean;
    selectedScope: boolean;
    selectionPolicyIncluded: boolean;
    selectionContextIncluded: boolean;
    skillInstructions?: string;
    skillHash: string;
}


export function gradeEditorialWriting(scenario: EditorialWritingScenario, evidence: EditorialWritingEvidence): EvaluationCheck[] {
    const checks: EvaluationCheck[] = [];
    add(checks, "Editorial stream completed", evidence.completed);
    add(checks, "runs the Editorial model directly without Assistant calls", evidence.assistantModelCalls === 0 && evidence.editorialModelCalls === 1);
    add(checks, "captured model input contains the declared source", evidence.sourceIncluded);
    add(checks, "captured model input uses the expected whole-Article or selection scope", evidence.selectedScope === scenario.selection);
    add(
        checks,
        "captured selection includes bounded read-only context",
        !scenario.selection || evidence.selectionPolicyIncluded && evidence.selectionContextIncluded
    );
    add(checks, "captured model input contains the fixed Skill guidance and hash", hasExpectedSkillGuidance(scenario, evidence));
    add(checks, "preserves source numbers", sameValues(findNumbers(scenario.selectedSource), findNumbers(evidence.text)));
    add(
        checks,
        "preserves each number's source meaning",
        (scenario.numberedSourceFacts ?? []).every((fact) => includesNumberedFact(evidence.text, fact))
    );
    add(checks, "preserves Markdown links and URLs", sameValues(findMarkdownLinks(scenario.selectedSource), findMarkdownLinks(evidence.text)));
    add(checks, "preserves source anchors", scenario.requiredSourceAnchors.every((anchor) => evidence.text.includes(anchor)));
    add(checks, "keeps requested Markdown structure", sameMarkdownStructure(scenario.selectedSource, evidence.text));
    add(checks, "keeps selection context outside the Proposal", scenario.excludedContext.every((context) => !evidence.text.includes(context)));

    return checks;
}


function hasExpectedSkillGuidance(scenario: EditorialWritingScenario, evidence: EditorialWritingEvidence): boolean {
    const expectedInstructions = scenario.request.skill?.instructions;
    if (!expectedInstructions || evidence.skillInstructions !== expectedInstructions)
        return false;

    return evidence.skillHash === createHash("sha256").update(expectedInstructions).digest("hex");
}


function findNumbers(value: string): string[] {
    return value.match(numberPattern) ?? [];
}


function findMarkdownLinks(value: string): string[] {
    return [...value.matchAll(markdownLinkPattern)].map(([, label, url]) => `${label}|${url}`);
}


function includesNumberedFact(value: string, fact: NonNullable<EditorialWritingScenario["numberedSourceFacts"]>[number]): boolean {
    const normalized = stripMarkdown(value).toLocaleLowerCase("en-US");
    const escapedNumber = escapeRegExp(fact.number);
    const escapedAnchor = escapeRegExp(fact.anchor.toLocaleLowerCase("en-US"));
    const numberBeforeAnchorPattern = new RegExp(`\\b${escapedNumber}\\s+${escapedAnchor}\\b`, "u");
    const anchorBeforeNumberPattern = new RegExp(`\\b${escapedAnchor}\\s*:\\s*${escapedNumber}\\b`, "u");
    const pattern = fact.numberPosition === "before-anchor" ? numberBeforeAnchorPattern : anchorBeforeNumberPattern;

    return pattern.test(normalized);
}


function stripMarkdown(value: string): string {
    return value.replace(markdownCharactersPattern, "").replace(markdownHeadingPrefixPattern, "").replace(markdownListPrefixPattern, "");
}


function escapeRegExp(value: string): string {
    return value.replace(markdownEscapePattern, "\\$&");
}


interface MarkdownStructure {
    headingLevels: number[];
    lists: { kind: "ordered" | "unordered"; depth: number; itemCount: number }[];
    codeFenceLanguages: string[];
    inlineCode: string[];
    strongEmphasisCount: number;
    emphasisCount: number;
    strikethroughCount: number;
    tables: { columnCount: number; rowCount: number }[];
    hasUnclosedCodeFence: boolean;
}


interface MarkdownStructureParserState {
    structure: MarkdownStructure;
    activeList?: MarkdownStructure["lists"][number];
    activeTable?: MarkdownStructure["tables"][number];
    openFenceLanguage?: string;
}


function sameMarkdownStructure(source: string, output: string): boolean {
    return JSON.stringify(readMarkdownStructure(source)) === JSON.stringify(readMarkdownStructure(output));
}


function readMarkdownStructure(value: string): MarkdownStructure {
    const state: MarkdownStructureParserState = {
        structure: {
            headingLevels: [],
            lists: [],
            codeFenceLanguages: [],
            inlineCode: [],
            strongEmphasisCount: 0,
            emphasisCount: 0,
            strikethroughCount: 0,
            tables: [],
            hasUnclosedCodeFence: false,
        }
    };
    for (const line of value.replace(markdownLineBreakPattern, "\n").split("\n"))
        addMarkdownStructureLine(state, line);

    state.structure.hasUnclosedCodeFence = state.openFenceLanguage !== undefined;

    return state.structure;
}


function addMarkdownStructureLine(state: MarkdownStructureParserState, line: string): void {
    if (updateCodeFence(state, line) || state.openFenceLanguage !== undefined)
        return;

    captureInlineStructure(state.structure, line);
    if (updateListStructure(state, line)) {
        state.activeTable = undefined;
        return;
    }

    state.activeList = undefined;
    if (updateTableStructure(state, line))
        return;

    state.activeTable = undefined;
}


function updateCodeFence(state: MarkdownStructureParserState, line: string): boolean {
    const fence = line.match(codeFencePattern);
    if (!fence)
        return false;

    if (state.openFenceLanguage === undefined) {
        state.openFenceLanguage = fence[2] ?? "";
    } else {
        state.structure.codeFenceLanguages.push(state.openFenceLanguage);
        state.openFenceLanguage = undefined;
    }

    state.activeList = undefined;
    state.activeTable = undefined;

    return true;
}


function captureInlineStructure(structure: MarkdownStructure, line: string): void {
    const heading = line.match(headingPattern);
    if (heading)
        structure.headingLevels.push(heading[1]!.length);

    structure.inlineCode.push(...(line.match(inlineCodePattern) ?? []));
    structure.strongEmphasisCount += line.match(strongEmphasisPattern)?.length ?? 0;
    structure.emphasisCount += line.match(emphasisPattern)?.length ?? 0;
    structure.strikethroughCount += line.match(strikethroughPattern)?.length ?? 0;
}


function updateListStructure(state: MarkdownStructureParserState, line: string): boolean {
    const listItem = line.match(listItemPattern);
    if (!listItem)
        return false;

    const kind = orderedListMarkerPattern.test(listItem[2]!) ? "ordered" : "unordered";
    const depth = Math.floor(listItem[1]!.replace(listIndentationPattern, "    ").length / 2);
    if (!state.activeList || state.activeList.kind !== kind || state.activeList.depth !== depth) {
        state.activeList = { kind, depth, itemCount: 0 };
        state.structure.lists.push(state.activeList);
    }

    state.activeList.itemCount++;

    return true;
}


function updateTableStructure(state: MarkdownStructureParserState, line: string): boolean {
    const row = getTableRow(line);
    if (!row)
        return false;

    if (row.separator)
        return state.activeTable?.columnCount === row.columnCount;

    if (state.activeTable?.columnCount === row.columnCount) {
        state.activeTable.rowCount++;
    } else {
        state.activeTable = { columnCount: row.columnCount, rowCount: 1 };
        state.structure.tables.push(state.activeTable);
    }

    return true;
}


function getTableRow(line: string): { columnCount: number; separator: boolean } | undefined {
    const trimmed = line.trim();
    if (!trimmed.startsWith("|") || !trimmed.endsWith("|"))
        return undefined;

    const cells = trimmed.slice(1, -1).split("|");

    return { columnCount: cells.length, separator: cells.every((cell) => tableSeparatorCellPattern.test(cell)) };
}


function sameValues(left: readonly string[], right: readonly string[]): boolean {
    const sortedLeft = [...left].sort();
    const sortedRight = [...right].sort();
    return sortedLeft.length === sortedRight.length && sortedLeft.every((value, index) => value === sortedRight[index]);
}


function add(checks: EvaluationCheck[], name: string, pass: boolean): void {
    checks.push({ dimension: "writing", name, pass });
}
