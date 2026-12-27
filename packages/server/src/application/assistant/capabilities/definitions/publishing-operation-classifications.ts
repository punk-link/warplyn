import { EDITORIAL_CAPABILITY } from "./editorial-capability-id.js";
import type { EditorialOperationClassification } from "./editorial-operation-classification.js";
import { callable, handoff, excluded } from "./editorial-operation-classification-builders.js";

export const publishingOperationClassifications: readonly EditorialOperationClassification[] = [
    callable(
        "publishing.inspect",
        "callable-read",
        EDITORIAL_CAPABILITY.INSPECT_PUBLISHING_GUIDANCE,
        "Inspect assigned Publishing guidance.",
        ["publishing guidance", "character limit"]
    ),
    handoff(
        "publishing.copy",
        "article-status",
        "Copy Markdown or plain text for publication.",
        "Copy remains an explicit local clipboard action.",
        ["copy markdown", "copy plain text"]
    ),
    excluded(
        "publishing.profiles.manage",
        "Create, edit, or delete Publishing profile definitions.",
        "Publishing profile definitions belong to Settings.",
        ["edit publishing profile", "new publishing profile"]
    ),
    excluded(
        "publishing.external",
        "Publish externally.",
        "Warplyn never publishes directly.",
        ["publish", "post externally"]
    ),
];
