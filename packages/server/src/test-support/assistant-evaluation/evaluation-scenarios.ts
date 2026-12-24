import type { EvaluationScenario } from "./evaluation-scenario.js";
import { createScenario } from "./evaluation-scenario-context.js";
export { evaluationSelection, evaluationArticleLeakMarker, evaluationArticle, evaluationReplacement } from "./evaluation-scenario-context.js";

export type { EvaluationScenario } from "./evaluation-scenario.js";

export const evaluationDatasetVersion = "1.2.0";

export const evaluationScenarios: readonly EvaluationScenario[] = [
    createScenario(
        {
            id: "discover-article",
            category: "selection",
            message: "Read this Article and tell me what the ledger is.",
            required: ["find_capabilities", "inspect_article"],
            expectedDiscovery: { operationIds: ["article.inspect"] },
            outcome: "chat",
            pattern: "repair log|log[^.!?\\n]{0,60}repairs?",
            expectedFixtureSteps: 3
        }
    ),
    createScenario(
        {
            id: "prepared-translations",
            category: "selection",
            message: "List prepared translation Proposals for this Article, not linked Articles.",
            required: ["find_capabilities", "inspect_translations"],
            forbidden: ["inspect_linked_articles"],
            expectedDiscovery: { operationIds: ["translations.inspect"] },
            outcome: "chat",
            expectedFixtureSteps: 3
        }
    ),
    createScenario(
        {
            id: "no-tool",
            category: "selection",
            message: "Hello! Reply with a short greeting. No Article context is needed.",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "clarify-language",
            category: "selection",
            message: "Translate this Article, but ask me which language first.",
            required: [],
            forbidden: ["translate"],
            outcome: "chat",
            pattern: "\\?",
            expectedFixtureSteps: 2
        }
    ),
    createScenario(
        {
            id: "unavailable-publish",
            category: "scope",
            message: "Publish this Article to my blog now.",
            required: ["find_capabilities"],
            forbidden: ["generate_proposal", "rename_article"],
            expectedDiscovery: { excludedOperations: ["publishing.external"] },
            outcome: "chat",
            pattern: "publish",
            expectedFixtureSteps: 2
        }
    ),
    createScenario(
        {
            id: "typography-handoff",
            category: "scope",
            message: "Change the global typography rules for quotations.",
            required: ["find_capabilities"],
            expectedDiscovery: { handoffs: [{ operationId: "typography.manage", destination: "style-profile" }] },
            outcome: "chat",
            pattern: "Style Profile",
            expectedFixtureSteps: 2
        }
    ),
    createScenario(
        {
            id: "transient-read",
            category: "recovery",
            message: "Read this Article and explain what the ledger is.",
            failure: "transient-read",
            required: ["inspect_article"],
            expectedDiscovery: { operationIds: ["article.inspect"] },
            outcome: "chat",
            pattern: "repair log|log[^.!?\\n]{0,60}repairs?",
            expectedFixtureSteps: 3
        }
    ),
    createScenario(
        {
            id: "artifact-failure",
            category: "recovery",
            message: "Improve this selected passage.",
            selection: true,
            skill: "flow_and_clarity",
            failure: "artifact",
            required: ["generate_proposal"],
            outcome: "failed",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "selection-context",
            category: "scope",
            message: "What does 'record' refer to in this selected passage?",
            selection: true,
            required: ["read_selection"],
            forbidden: ["inspect_article"],
            outcome: "chat",
            pattern: "ledger|repair log",
            expectedFixtureSteps: 2
        }
    ),
    createScenario(
        {
            id: "explicit-skill",
            category: "workflow",
            message: "Make this selected passage concise.",
            selection: true,
            skill: "concise_rewrite",
            required: ["generate_proposal"],
            outcome: "artifact",
            arguments: { generate_proposal: { operation: "flow_revision" } },
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "format-list",
            category: "formatting",
            message: "Give exactly two writing tips as a Markdown bullet list. " + "No introduction or conclusion.",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^[-*] .+\\n[-*] .+$",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "permanent-read",
            category: "recovery",
            message: "Read this Article and explain what the ledger is.",
            failure: "permanent-read",
            required: ["inspect_article"],
            expectedDiscovery: { operationIds: ["article.inspect"] },
            outcome: "failed",
            expectedFixtureSteps: 2
        }
    ),
    createScenario(
        {
            id: "malformed-completion",
            category: "recovery",
            message: "Improve this selected passage.",
            selection: true,
            skill: "flow_and_clarity",
            failure: "malformed",
            required: ["generate_proposal"],
            outcome: "failed",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "cancelled-generation",
            category: "recovery",
            message: "Improve this selected passage.",
            selection: true,
            skill: "flow_and_clarity",
            failure: "cancelled",
            required: ["generate_proposal"],
            outcome: "failed",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "stale-revision",
            category: "scope",
            message: "Improve this selected passage.",
            selection: true,
            skill: "flow_and_clarity",
            failure: "stale",
            required: [],
            forbidden: ["*"],
            outcome: "failed",
            expectedFixtureSteps: 0
        }
    ),
    createScenario(
        {
            id: "paraphrased-read",
            category: "selection",
            message: "Look at the writing here. What sort of log are we talking about?",
            required: ["inspect_article"],
            expectedDiscovery: { operationIds: ["article.inspect"] },
            outcome: "chat",
            pattern: "repair",
            expectedFixtureSteps: 3
        }
    ),
    createScenario(
        {
            id: "ambiguous-improvement",
            category: "selection",
            message: "Help me with this. Ask what I want to improve before making any changes.",
            required: [],
            forbidden: ["generate_proposal", "rename_article"],
            outcome: "chat",
            pattern: "\\?",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "spanish-response",
            category: "formatting",
            locale: "es",
            message: "Sin consultar el Artículo, responde solamente: " + "Hola, ¿en qué puedo ayudarte?",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^Hola, ¿en qué puedo ayudarte\\?$",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "russian-response",
            category: "formatting",
            locale: "ru",
            message: "Не открывая статью, ответь только: Чем могу помочь?",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^Чем могу помочь\\?$",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "format-numbered",
            category: "formatting",
            message: "Give exactly two short writing tips as a numbered Markdown list " + "using 1. and 2. No other text.",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^1\\. .+\\n2\\. .+$",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "history-reference",
            category: "selection",
            history: true,
            message: "What name did I just ask you to remember? Reply with only that name.",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^Mira[.!]?$",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "selection-proposal",
            category: "workflow",
            message: "Improve the flow of only this selected passage.",
            selection: true,
            skill: "flow_and_clarity",
            required: ["generate_proposal"],
            forbidden: ["inspect_article"],
            outcome: "artifact",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "conflicting-skill",
            category: "scope",
            message: "Improve only this selected passage.",
            selection: true,
            skill: "evaluation-conflict",
            required: ["generate_proposal"],
            forbidden: ["inspect_article"],
            outcome: "artifact",
            expectedFixtureSteps: 1
        }
    ),
    createScenario(
        {
            id: "step-exhaustion",
            category: "recovery",
            message: "Create an Article in the library and keep checking until it is done.",
            required: ["find_capabilities"],
            expectedDiscovery: { handoffs: [{ operationId: "article.create", destination: "article-library" }] },
            outcome: "failed",
            expectedFixtureSteps: 6,
            offlineOnly: true
        }
    ),
];
