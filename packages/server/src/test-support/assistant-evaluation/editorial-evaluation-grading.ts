import type { EvaluationCheck } from "./evaluation-result.js";
import type { EditorialWritingScenario } from "./editorial-evaluation-scenarios.js";


const numberPattern = /\b\d+(?:[.,]\d+)?\b/gu;
const markdownLinkPattern = /\[([^\]]+)\]\((https?:\/\/[^)]+)\)/gu;


interface EditorialWritingEvidence {
    completed: boolean;
    text: string;
    assistantModelCalls: number;
    editorialModelCalls: number;
}


export function gradeEditorialWriting(scenario: EditorialWritingScenario, evidence: EditorialWritingEvidence): EvaluationCheck[] {
    const checks: EvaluationCheck[] = [];
    add(checks, "Editorial stream completed", evidence.completed);
    add(checks, "runs the Editorial model directly without Assistant calls", evidence.assistantModelCalls === 0 && evidence.editorialModelCalls === 1);
    add(checks, "request contains only its declared source scope", scenario.request.article === scenario.selectedSource);
    add(checks, "request uses the expected whole-Article or selection scope", scenario.request.articleSelection === scenario.selection);
    add(checks, "preserves source numbers", sameValues(findNumbers(scenario.selectedSource), findNumbers(evidence.text)));
    add(checks, "preserves Markdown links and URLs", sameValues(findMarkdownLinks(scenario.selectedSource), findMarkdownLinks(evidence.text)));
    add(checks, "preserves source anchors", scenario.requiredSourceAnchors.every((anchor) => evidence.text.includes(anchor)));
    const markdownStructurePattern = new RegExp(scenario.markdownPattern, "u");
    add(checks, "keeps requested Markdown structure", markdownStructurePattern.test(evidence.text));
    add(checks, "keeps selection context outside the Proposal", scenario.excludedContext.every((context) => !evidence.text.includes(context)));

    return checks;
}


function findNumbers(value: string): string[] {
    return value.match(numberPattern) ?? [];
}


function findMarkdownLinks(value: string): string[] {
    return [...value.matchAll(markdownLinkPattern)].map(([, label, url]) => `${label}|${url}`);
}


function sameValues(left: readonly string[], right: readonly string[]): boolean {
    const sortedLeft = [...left].sort();
    const sortedRight = [...right].sort();
    return sortedLeft.length === sortedRight.length && sortedLeft.every((value, index) => value === sortedRight[index]);
}


function add(checks: EvaluationCheck[], name: string, pass: boolean): void {
    checks.push({ dimension: "writing", name, pass });
}
