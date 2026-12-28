import assert from "node:assert/strict";
import test from "node:test";
import { refreshReleaseEvidence } from "./prepare-release-evaluation.mjs";


// Product scenarios: application.assistant-evaluation-release-evidence
function fixture() {
    const calls = [];
    const compared = [];
    const suite = { offline: "missing or stale offline evidence" };
    const state = {
        impact: { live: true, suites: ["assistant"], uncertain: false },
        readiness: "missing or stale evidence",
        suiteEvidence: { required: { assistant: suite } },
        evidence: "previous"
    };
    const services = {
        inspect: () => state,
        compare: (report) => compared.push(report),
        checkSource: () => undefined,
        run: async (args) => {
            calls.push(args);
            if (args[0] === "assistant:eval:offline") {
                suite.offline = "ready";
            } else {
                state.readiness = "ready";
                state.evidence = "current";
            }
        }
    };
    const refresh = (budget = 0.5) => refreshReleaseEvidence({}, { print: () => undefined, budget }, services);

    return { calls, compared, state, suite, services, refresh };
}


test(
    "refreshes offline before live once and reuses completed evidence",
    async () => {
        const { refresh, calls, compared } = fixture();
        await refresh(0.25);
        assert.deepEqual(compared, ["previous", "current"]);
        await refresh(0.25);
        assert.deepEqual(
            calls,
            [
                ["assistant:eval:offline"],
                ["assistant:eval", "--", "--live", "--config", "assistant-evaluation.example.json", "--budget", "0.25"]
            ]
        );
    }
);


test(
    "never spends on uncertain, disabled, already failed or unselected evaluations",
    async () => {
        const { refresh, state, calls } = fixture();
        state.impact.uncertain = true;
        await refresh();
        assert.equal(calls.length, 0);
        state.impact.uncertain = false;
        await refresh(0);
        state.readiness = "missing or failed scenario: read";
        await refresh();
        state.impact.live = false;
        state.readiness = "missing or stale evidence";
        await refresh();
        assert.deepEqual(calls, [["assistant:eval:offline"]]);
    }
);


test(
    "dirty inputs and failing offline checks stop before paid work",
    async () => {
        const { services, calls, refresh, suite } = fixture();
        services.checkSource = () => {
            throw new Error("Source changed");
        };
        await assert.rejects(refresh());
        services.checkSource = () => undefined;
        suite.offline = "unexpected offline outcome";
        await assert.rejects(refresh());
        assert.equal(calls.length, 0);
    }
);
