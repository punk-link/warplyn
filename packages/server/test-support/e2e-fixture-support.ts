import { BUILT_IN_SKILL, EDITORIAL_OPERATION, FACT_CHECK_STATUS } from "@skladno/shared";

import type { AssistantAgentRequest } from "../src/application/assistant/agent/requests/assistant-agent-request.js";
import type { EditorialEngineEvent } from "../src/application/editorial/engine/events/editorial-engine-event.js";
import type { EditorialEngineRequest } from "../src/application/editorial/engine/requests/editorial-engine-request.js";
import { EDITORIAL_ENGINE_EVENT } from "../src/application/editorial/engine/events/editorial-engine-events.js";


export type EditorialFixtureKind = "editor-notes" | "selection" | "provider-error" | "wait" | "edit" | "concise" | "fact-check" | "translation" | "proposal";


export function getAssistantFixtureCapability(
    request: AssistantAgentRequest,
): "fact_check" | "translate" | "generate_proposal" | undefined {
    const capabilities = request.initialActiveCapabilities;
    if (capabilities?.includes("fact_check"))
        return "fact_check";

    if (capabilities?.includes("translate"))
        return "translate";

    if (capabilities?.includes("generate_proposal") || request.message.startsWith("E2E edit") || request.message === "Change ё to е")
        return "generate_proposal";

    return undefined;
}


export function getEditorialFixtureKind(request: EditorialEngineRequest): EditorialFixtureKind {
    if (request.authorContext.startsWith("E2E edit with editor notes"))
        return "editor-notes";

    if (request.authorContext === "E2E edit bounded selection")
        return "selection";

    if (request.authorContext === "provider error")
        return "provider-error";

    if (request.authorContext === "wait")
        return "wait";

    if (request.authorContext.startsWith("E2E edit"))
        return "edit";

    if (request.skillId === BUILT_IN_SKILL.CONCISE_REWRITE)
        return "concise";

    if (request.operation === EDITORIAL_OPERATION.FACT_CHECK)
        return "fact-check";

    if (request.operation === EDITORIAL_OPERATION.TRANSLATION)
        return "translation";

    return "proposal";
}


export function completedFixture(responseId: string, text: string): EditorialEngineEvent {
    return { type: EDITORIAL_ENGINE_EVENT.COMPLETED, responseId, text };
}


export async function* streamSelectableFixtureClaims(request: EditorialEngineRequest, signal: AbortSignal): AsyncIterable<EditorialEngineEvent> {
    const first = "The first fixture claim.";
    const second = "The second fixture claim.";
    yield {
        type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS,
        tool: "claim_extraction",
        status: "completed",
        claims: [
            { claim: first, checked: false }, { claim: second, checked: false },
        ]
    };

    yield {
        type: EDITORIAL_ENGINE_EVENT.TOOL_STATUS,
        tool: "claim_extraction",
        status: "completed",
        claims: [
            { claim: first, checked: false, checking: true }, { claim: second, checked: false, checking: true },
        ]
    };

    await waitForFixtureSelection(request, signal, first);
    if (signal.aborted)
        return;

    const claims = request.authorContext === "restore pending claims" ? [first, second] : [second];
    yield {
        type: EDITORIAL_ENGINE_EVENT.COMPLETED,
        responseId: "e2e-fact-check",
        text: "",
        factCheck: {
            findings: claims.map(
                (claim) => ({
                    claim,
                    status: FACT_CHECK_STATUS.SUPPORTED,
                    rationale: "Fixture evidence.",
                    uncertainty: "low",
                    sources: [],
                })
            )
        }
    };
}


function waitForFixtureSelection(request: EditorialEngineRequest, signal: AbortSignal, claim: string): Promise<void> {
    return new Promise(
        (resolve) => {
            let skipped = false;
            const interval = setInterval(
                () => {
                    skipped ||= Boolean(request.skipFactCheckClaim?.(claim));
                    if (signal.aborted || (skipped && (request.authorContext === "inspect pending claims" || !request.skipFactCheckClaim?.(claim)))) {
                        clearInterval(interval);
                        clearTimeout(timeout);
                        resolve();
                    }
                },
                20
            );
            const timeout = setTimeout(
                () => {
                    clearInterval(interval);
                    resolve();
                },
                60_000
            );
        }
    );
}
