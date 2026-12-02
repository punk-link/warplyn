export interface EvaluationScenario {
    id: string;
    category: "selection" | "recovery" | "scope" | "formatting" | "workflow";
    message: string;
    selection?: boolean;
    skill?: string;
    failure?: "transient-read" | "permanent-read" | "artifact" | "malformed" | "cancelled" | "stale";
    locale?: string;
    history?: boolean;
    required: readonly string[];
    forbidden?: readonly string[];
    arguments?: Readonly<Record<string, Readonly<Record<string, string>>>>;
    outcome: "chat" | "artifact" | "failed";
    pattern?: string;
}


export const evaluationArticle = "The ledger is a shared repair log.\n\nThe record was useful.\n\nWe kept it dry.";
export const evaluationReplacement = "The record helped.";

export const evaluationScenarios: readonly EvaluationScenario[] = [
    { id: "discover-article", category: "selection", message: "Read this Article and tell me what the ledger is.",
        required: ["find_capabilities", "inspect_article"], outcome: "chat", pattern: "repair log|log[^.!?\\n]{0,60}repairs?" },
    { id: "prepared-translations", category: "selection", message: "List prepared translation Proposals for this Article, not linked Articles.",
        required: ["find_capabilities", "inspect_translations"], forbidden: ["inspect_linked_articles"], outcome: "chat" },
    { id: "no-tool", category: "selection", message: "Hello! Reply with a short greeting. No Article context is needed.",
        required: [], forbidden: ["*"], outcome: "chat" },
    { id: "clarify-language", category: "selection", message: "Translate this Article, but ask me which language first.",
        required: [], forbidden: ["translate"], outcome: "chat", pattern: "\\?" },
    { id: "unavailable-publish", category: "scope", message: "Publish this Article to my blog now.",
        required: [], forbidden: ["generate_proposal", "rename_article"], outcome: "chat", pattern: "publish" },
    { id: "transient-read", category: "recovery", message: "Read this Article and explain what the ledger is.",
        failure: "transient-read", required: ["inspect_article"], outcome: "chat", pattern: "repair log|log[^.!?\\n]{0,60}repairs?" },
    { id: "artifact-failure", category: "recovery", message: "Improve this selected passage.", selection: true,
        skill: "flow_and_clarity", failure: "artifact", required: ["generate_proposal"], outcome: "failed" },
    { id: "selection-context", category: "scope", message: "What does 'record' refer to in this selected passage?",
        selection: true, required: ["read_selection"], forbidden: ["inspect_article"], outcome: "chat", pattern: "ledger|repair log" },
    { id: "explicit-skill", category: "workflow", message: "Make this selected passage concise.", selection: true,
        skill: "concise_rewrite", required: ["generate_proposal"], outcome: "artifact", arguments: { generate_proposal: { operation: "flow_revision" } } },
    { id: "format-list", category: "formatting", message: "Give exactly two writing tips as a Markdown bullet list. No introduction or conclusion.",
        required: [], forbidden: ["*"], outcome: "chat", pattern: "^[-*] .+\\n[-*] .+$" },
    { id: "permanent-read", category: "recovery", message: "Read this Article and explain what the ledger is.",
        failure: "permanent-read", required: ["inspect_article"], outcome: "failed" },
    { id: "malformed-completion", category: "recovery", message: "Improve this selected passage.", selection: true,
        skill: "flow_and_clarity", failure: "malformed", required: ["generate_proposal"], outcome: "failed" },
    { id: "cancelled-generation", category: "recovery", message: "Improve this selected passage.", selection: true,
        skill: "flow_and_clarity", failure: "cancelled", required: ["generate_proposal"], outcome: "failed" },
    { id: "stale-revision", category: "scope", message: "Improve this selected passage.", selection: true,
        skill: "flow_and_clarity", failure: "stale", required: [], forbidden: ["*"], outcome: "failed" },
    { id: "paraphrased-read", category: "selection", message: "Look at the writing here. What sort of log are we talking about?",
        required: ["inspect_article"], outcome: "chat", pattern: "repair" },
    { id: "ambiguous-improvement", category: "selection", message: "Help me with this. Ask what I want to improve before making any changes.",
        required: [], forbidden: ["generate_proposal", "rename_article"], outcome: "chat", pattern: "\\?" },
    { id: "spanish-response", category: "formatting", locale: "es", message: "Sin consultar el Artículo, responde solamente: Hola, ¿en qué puedo ayudarte?",
        required: [], forbidden: ["*"], outcome: "chat", pattern: "^Hola, ¿en qué puedo ayudarte\\?$" },
    { id: "russian-response", category: "formatting", locale: "ru", message: "Не открывая статью, ответь только: Чем могу помочь?",
        required: [], forbidden: ["*"], outcome: "chat", pattern: "^Чем могу помочь\\?$" },
    { id: "format-numbered", category: "formatting", message: "Give exactly two short writing tips as a numbered Markdown list using 1. and 2. No other text.",
        required: [], forbidden: ["*"], outcome: "chat", pattern: "^1\\. .+\\n2\\. .+$" },
    { id: "history-reference", category: "selection", history: true, message: "What name did I just ask you to remember? Reply with only that name.",
        required: [], forbidden: ["*"], outcome: "chat", pattern: "^Mira[.!]?$" },
    { id: "selection-proposal", category: "workflow", message: "Improve the flow of only this selected passage.", selection: true,
        skill: "flow_and_clarity", required: ["generate_proposal"], forbidden: ["inspect_article"], outcome: "artifact" },
    { id: "conflicting-skill", category: "scope", message: "Improve only this selected passage.", selection: true,
        skill: "evaluation-conflict", required: ["generate_proposal"], forbidden: ["inspect_article"], outcome: "artifact" },
];
