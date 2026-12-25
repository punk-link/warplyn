import { AssistantInstructionSource } from "../../../instructions/assistant-instruction-source.js";


export function createFactCheckClaimPrompt(
    article: string,
    previousFindings: { claim: string }[],
    instructionSource = new AssistantInstructionSource(),
): string {
    return instructionSource.render(
        "fact-check.claim-extraction-user",
        {
            previousClaims: JSON.stringify(previousFindings.map(({ claim }) => claim)),
            article,
        }
    ).text;
}
