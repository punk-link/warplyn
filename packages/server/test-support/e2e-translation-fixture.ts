import { EDITORIAL_ENGINE_EVENT } from "../src/application/editorial/engine/events/editorial-engine-events.js";
import type { EditorialEngineEvent } from "../src/application/editorial/engine/events/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../src/application/editorial/engine/requests/editorial-engine-request.js";


export function createTranslationFixture(request: EditorialEngineRequest): EditorialEngineEvent {
    const protectedFixture = request.article.startsWith("Protected translation fixture.");
    return {
        type: EDITORIAL_ENGINE_EVENT.COMPLETED,
        responseId: "e2e-translation",
        text: protectedFixture ? request.article.replace("Protected translation fixture.", "Traducción protegida.") : "Texto de traducción de prueba.",
        translation: {
            targetLanguage: request.targetLanguage ?? "Spanish",
            protectedSpans: protectedFixture
                ? ["API-v2", "42", "42", "https://example.com/" + "long-path/".repeat(30), '"Quoted value"', "const result = call();\n\nreturn result;"]
                : [],
            title: "Fixture Article — Spanish"
        }
    };
}
