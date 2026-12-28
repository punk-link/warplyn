import assert from "node:assert/strict";
import test from "node:test";
import { createLiveProvider } from "./assistant-evaluation-live-provider.mjs";
import { classifyAssistantImpact } from "../release/assistant-evaluation-impact.mjs";


test(
    "live release samples receive the Assistant agent, instrumentation and verifier",
    async () => {
        const scenario = { id: "discover-article" };
        const runtime = {
            agent: {},
            engine: {},
            verifier: {},
            telemetry: {},
            telemetryEvents: [],
            modelCalls: () => [],
            modelStepCount: () => 0
        };
        const execution = { ...runtime, config: { liveWorkflow: true }, budget: { usage: {} } };
        const run = async (selected, input) => {
            assert.equal(selected, scenario);
            for (const [key, value] of Object.entries(runtime))
                assert.equal(input[key], value, key);

            assert.equal(input.liveWorkflow, true);
            assert(input.signal instanceof AbortSignal);

            return { status: "completed" };
        };
        const provider = createLiveProvider(execution, [scenario], run, { results: [] }, () => undefined);
        await provider.callApi("", { vars: { scenario: scenario.id, repeat: 0 } });
        assert(classifyAssistantImpact(["scripts/evaluation/live/assistant-evaluation-live-provider.mjs"], []).live);
    }
);
