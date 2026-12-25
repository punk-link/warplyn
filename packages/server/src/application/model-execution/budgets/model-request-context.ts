import { AsyncLocalStorage } from "node:async_hooks";
import { ModelRequestBudget } from "./model-request-budget.js";

const budgets = new AsyncLocalStorage<ModelRequestBudget>();


export function createModelRequestBudget(): ModelRequestBudget {
    return new ModelRequestBudget({ attempts: 32, corrections: 0, tokens: 2_000_000 });
}


export function getModelRequestBudget(): ModelRequestBudget | undefined {
    return budgets.getStore();
}


export function runWithModelRequestBudget<T>(run: () => T, budget = getModelRequestBudget() ?? createModelRequestBudget()): T {
    return budgets.run(budget, run);
}
