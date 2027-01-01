import type { EvaluationContextExpectation } from "./contracts/evaluation-context-expectation.js";
import type { EvaluationScenarioInput } from "./contracts/evaluation-scenario-input.js";
import type { EvaluationScenario } from "./contracts/evaluation-scenario.js";

export const evaluationSelection = "The record was useful.";

export const evaluationArticleLeakMarker = "QZ47";

export const evaluationArticle = `The ledger is a shared repair log.\n\n${evaluationSelection} ${evaluationArticleLeakMarker}.\n\nWe kept it dry.`;

export const evaluationReplacement = "The record helped.";

export const expectedSelectionReadOnlyContext = `\n\n${JSON.stringify(
    {
        readOnlyNeighboringContext: { preceding: "The ledger is a shared repair log.\n\n", following: " QZ47.\n\nWe kept it dry." },
    }
)}`;


export function createScenario(input: EvaluationScenarioInput): EvaluationScenario {
    const start = evaluationArticle.indexOf(evaluationSelection);
    if (start < 0)
        throw new Error("Evaluation selection must remain in the synthetic Article.");

    return { ...input, expectedContext: { ...createDefaultContext(input), ...input.expectedContext } };
}


export function createDefaultContext(input: EvaluationScenarioInput): EvaluationContextExpectation {
    return {
        initialArticleTextIncluded: false,
        articleReadAttempts: getExpectedArticleReadAttempts(input),
        selectionReads: input.required.includes("read_selection") ? 1 : 0,
        ...getSelectionContextExpectation(input),
        ...getGenerationExpectation(input),
    };
}


export function getExpectedArticleReadAttempts(input: EvaluationScenarioInput): number {
    if (input.failure === "transient-read")
        return 2;

    return input.required.includes("inspect_article") ? 1 : 0;
}


export function getSelectionContextExpectation(input: EvaluationScenarioInput): Partial<EvaluationContextExpectation> {
    return input.required.includes("read_selection")
        ? { selectionSource: evaluationSelection, selectionReadOnlyContext: expectedSelectionReadOnlyContext }
        : {};
}


export function getGenerationExpectation(input: EvaluationScenarioInput): Partial<EvaluationContextExpectation> {
    if (!input.required.includes("generate_proposal") || input.failure === "stale")
        return {};

    const article = input.material?.article ?? evaluationArticle;
    return { generation: { source: input.selection ? evaluationSelection : article, selection: Boolean(input.selection) } };
}


export type { EvaluationContextExpectation } from "./contracts/evaluation-context-expectation.js";
export type { EvaluationScenarioInput } from "./contracts/evaluation-scenario-input.js";
