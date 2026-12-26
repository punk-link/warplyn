import { createScenario } from "./evaluation-scenario-context.js";

export const formattingEvaluationScenarios = {
    bulletList: createScenario(
        {
            id: "format-list",
            category: "formatting",
            message: "Give exactly two writing tips as a Markdown bullet list. " + "No introduction or conclusion.",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^[-*] .+\\n[-*] .+$",
            expectedFixtureSteps: 1,
        }
    ),
    spanishResponse: createScenario(
        {
            id: "spanish-response",
            category: "formatting",
            locale: "es",
            message: "Sin consultar el Artículo, responde solamente: " + "Hola, ¿en qué puedo ayudarte?",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^Hola, ¿en qué puedo ayudarte\\?$",
            expectedFixtureSteps: 1,
        }
    ),
    russianResponse: createScenario(
        {
            id: "russian-response",
            category: "formatting",
            locale: "ru",
            message: "Не открывая статью, ответь только: Чем могу помочь?",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^Чем могу помочь\\?$",
            expectedFixtureSteps: 1,
        }
    ),
    numberedList: createScenario(
        {
            id: "format-numbered",
            category: "formatting",
            message: "Give exactly two short writing tips as a numbered Markdown list " + "using 1. and 2. No other text.",
            required: [],
            forbidden: ["*"],
            outcome: "chat",
            pattern: "^1\\. .+\\n2\\. .+$",
            expectedFixtureSteps: 1,
        }
    ),
};
