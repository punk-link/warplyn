import { captureAssistantCalls } from "./effective-model-call-fixtures/assistant.js";
import { captureEditorialCalls } from "./effective-model-call-fixtures/editorial.js";
import { captureFactCheckCalls } from "./effective-model-call-fixtures/fact-check.js";
import { captureIntentCalls, captureSupportingCalls } from "./effective-model-call-fixtures/supporting.js";


export async function captureEffectiveModelCallFixtures() {
    const [assistant, editorial, factCheck, intent, supporting] = await Promise.all(
        [
            captureAssistantCalls(),
            captureEditorialCalls(),
            captureFactCheckCalls(),
            captureIntentCalls(),
            captureSupportingCalls(),
        ]
    );

    return { ...assistant, editorial, factCheck, intent, supporting };
}
