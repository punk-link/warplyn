import assert from "node:assert/strict";
import Ajv from "ajv";
import { ReleaseReviewIncompleteError } from "./release-notes-incomplete-error.mjs";
import { ReleaseNotesCitationError } from "../evidence/release-notes-citation-error.mjs";


const citationPathPattern = /\/(?:evidenceIds|commits|entryEvidence|securityEvidenceIds|securityCommits)(?:\/|$)/;


function completedOutput(payload) {
    if (payload?.status === "incomplete")
        throw new ReleaseReviewIncompleteError();

    assert(payload?.status === "completed" && Array.isArray(payload.output), "Release-note generation did not complete. Retry preparation.");
    const messages = payload.output.filter((item) => item.type === "message");
    if (messages.some((item) => item.status === "incomplete"))
        throw new ReleaseReviewIncompleteError();

    assert(
        messages.length > 0 && messages.every((item) => item.status === "completed" && Array.isArray(item.content)),
        "Release-note generation returned an incomplete message. Retry preparation."
    );
    const content = messages.flatMap((item) => item.content);
    assert(
        content.every((part) => part.type === "output_text" && typeof part.text === "string"),
        "Release-note generation was refused or returned unsupported content. Retry preparation."
    );
    try {
        return JSON.parse(content.map((part) => part.text).join(""));
    } catch {
        throw new Error("Release-note generation returned unreadable JSON. Retry preparation.");
    }
}


export async function requestReleaseReview(input, { instructions, schema, name = "release_summary" }, { apiKey, model, fetchResponse }) {
    const response = await fetchReleaseReview(input, { instructions, schema, name }, { apiKey, model, fetchResponse });

    assert(response.ok, `Release-note generation failed with HTTP ${response.status}. Check API access, billing, and model configuration.`);
    let payload;
    try {
        payload = await response.json();
    } catch {
        throw new Error("OpenAI returned an unreadable response. Retry preparation; no notes were saved.");
    }

    const result = completedOutput(payload);
    const validator = new Ajv();
    const valid = validator.validate(schema, result);
    const citationFailure = validator.errors?.some(
        (error) =>
            ["enum", "pattern"].includes(error.keyword) && citationPathPattern.test(error.instancePath)
    );
    if (!valid && citationFailure)
        throw new ReleaseNotesCitationError();

    assert(valid, "Generated release notes do not match the required format. Retry preparation.");

    return result;
}


async function fetchReleaseReview(input, { instructions, schema, name }, { apiKey, model, fetchResponse }) {
    let response;
    try {
        response = await fetchResponse(
            "https://api.openai.com/v1/responses",
            {
                method: "POST",
                redirect: "error",
                signal: AbortSignal.timeout(120_000),
                headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
                body: JSON.stringify(
                    {
                        model,
                        store: false,
                        max_output_tokens: 16000,
                        reasoning: { effort: "medium" },
                        instructions,
                        input: JSON.stringify(input),
                        text: { format: { type: "json_schema", name, strict: true, schema } }
                    }
                ),
            }
        );
    } catch {
        throw new Error("Could not reach OpenAI for release-note generation. Check connectivity and retry; no notes were saved.");
    }

    return response;
}
