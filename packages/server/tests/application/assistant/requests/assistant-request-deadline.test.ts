import assert from "node:assert/strict";
import test from "node:test";
import { getAssistantRequestTimeoutMs } from "../../../../src/application/assistant/requests/assistant-request-deadline.js";


// Product scenario: editorial-workflows.assistant-request-timeout
for (const [name, value, expected] of [
    ["missing Settings uses the two-minute default", undefined, 120_000],
    ["configured three-minute policy is converted to milliseconds", { assistantRequestTimeoutMinutes: 3 }, 180_000],
    ["unlimited policy disables the deadline", { assistantRequestTimeoutMinutes: "unlimited" }, undefined],
] as const) {
    test(
        name,
        () => {
            const timeout = getAssistantRequestTimeoutMs(
                {
                    getSetting: () => value === undefined ? undefined : { key: "application-general", value, updatedAt: "now" },
                    saveSetting: () => {
                        throw new Error("Policy reads must not write Settings");
                    },
                }
            );
            assert.equal(timeout, expected);
        }
    );
}
