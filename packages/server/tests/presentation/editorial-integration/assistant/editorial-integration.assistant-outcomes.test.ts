import assert from "node:assert/strict";
import test from "node:test";
import { assistantOutcomeReportPath, type AssistantOutcomeReport } from "@skladno/shared";
import { ModelExecutionError } from "../../../../src/application/model-execution/errors/model-execution-error.js";
import { withService } from "../editorial-integration.test-utils.js";
import { consumeOutcomes, discoveryLoopEngine, outcomeEngine, prepareOutcomeRequest } from "./assistant-outcomes.test-utils.js";

// Product scenarios: cross-cutting.assistant-local-outcomes
test(
    "interrupted Findings persistence failures count as completion failures without artifacts",
    async () => {
        const engine = outcomeEngine(
            async function* () {
                yield {
                    type: "fact_check_progress",
                    factCheck: {
                        findings: [{ claim: "Synthetic claim", status: "supported", rationale: "Synthetic", uncertainty: "Low", sources: [] }],
                        incomplete: true,
                    },
                };
                throw new Error("PRIVATE-stream-failure");
            }
        );
        await withService(
            engine,
            async (_url, persistence, services) => {
                const request = prepareOutcomeRequest(services);
                persistence.factChecks.saveFactCheckRun = () => {
                    throw new Error("PRIVATE-storage-failure");
                };
                await assert.rejects(consumeOutcomes(services, request), { message: "PRIVATE-storage-failure" });
                const report = services.assistant.outcomes.snapshot();
                assert.equal(report.runs.outcomes.completion_failure, 1);
                assert.equal(report.artifacts.none, 1);
                assert.equal(report.artifacts.partial_findings, 0);
                assert.ok(!JSON.stringify(report).includes("PRIVATE"));
            }
        );
    }
);

test(
    "production discovery misses and six-step exhaustion aggregate through the real SDK loop",
    async () => {
        const { engine, model } = discoveryLoopEngine();
        await withService(
            engine,
            async (url, persistence, services) => {
                const request = prepareOutcomeRequest(services);
                await assert.rejects(consumeOutcomes(services, request), { code: "incomplete_stream" });
                assert.equal(model.doStreamCalls.length, 6);
                assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "failed");
                const response = await fetch(`${url}${assistantOutcomeReportPath}`);
                assert.equal(response.status, 200);
                assert.equal(response.headers.get("cache-control"), "no-store");
                const report = await response.json() as AssistantOutcomeReport;
                assert.equal(report.runs.count, 1);
                assert.equal(report.runs.outcomes.step_exhaustion, 1);
                assert.equal(report.steps.count, 6);
                assert.equal(report.discoveryMisses, 6);
                assert.equal(report.artifacts.none, 1);
                assert.ok(report.runs.durationMs >= report.steps.durationMs);
                assert.ok(!JSON.stringify(report).includes("PRIVATE"));
                assert.ok(!JSON.stringify(report).includes(request.articleId));
                const denied = await fetch(`${url}${assistantOutcomeReportPath}`, { method: "DELETE", headers: { origin: "https://untrusted.invalid" } });
                assert.equal(denied.status, 403);
                assert.equal(services.assistant.outcomes.snapshot().runs.count, 1);
                const cleared = await fetch(`${url}${assistantOutcomeReportPath}`, { method: "DELETE" });
                assert.equal(cleared.status, 204);
                assert.equal(services.assistant.outcomes.snapshot().runs.count, 0);
            }
        );
    }
);

test(
    "a production discovery miss may complete a reply without claiming routing correctness",
    async () => {
        const engine = outcomeEngine(
            async function* (request, signal) {
                const discover = request.tools.find((tool) => tool.capability === "find_capabilities")!;
                assert.deepEqual(await discover.execute({ query: "zzzzzzzzzz" }, signal), []);
                yield { type: "completed", responseId: "PRIVATE-response", text: "Please clarify." };
            }
        );
        await withService(
            engine,
            async (_url, _persistence, services) => {
                await consumeOutcomes(services, prepareOutcomeRequest(services));
                const report = services.assistant.outcomes.snapshot();
                assert.equal(report.runs.outcomes.completed, 1);
                assert.equal(report.discoveryMisses, 1);
                assert.equal(report.artifacts.none, 1);
                assert.ok(!JSON.stringify(report).includes("correct"));
            }
        );
    }
);

test(
    "completed artifact counts require persisted completion, not a generated tool result",
    async () => {
        const engine = outcomeEngine(
            async function* (request, signal) {
                await request.tools.find((tool) => tool.capability === "generate_proposal")!.execute({ operation: "flow_revision" }, signal);
                yield { type: "completed", responseId: "PRIVATE-response", text: "Generated." };
            }
        );
        await withService(
            engine,
            async (_url, persistence, services) => {
                const request = prepareOutcomeRequest(services, "flow_and_clarity");
                await consumeOutcomes(services, request);
                assert.equal(persistence.editorialArtifacts.listEditorialArtifacts(request.articleId).length, 1);
                const report = services.assistant.outcomes.snapshot();
                assert.equal(report.runs.outcomes.completed, 1);
                assert.equal(report.artifacts.proposal, 1);
                assert.ok(!JSON.stringify(report).includes("PRIVATE"));
            }
        );
    }
);

test(
    "validation, cancellation and completion failures remain distinct and retain no private errors",
    async () => {
        for (const kind of ["validation", "cancelled", "completion"] as const) {
            const controller = new AbortController();
            const engine = outcomeEngine(
                async function* () {
                    if (kind === "validation")
                        throw new ModelExecutionError("invalid_output", "PRIVATE-error");

                    if (kind === "cancelled") {
                        controller.abort(new Error("PRIVATE-cancellation"));
                        controller.signal.throwIfAborted();
                    }

                    yield { type: "completed", responseId: "PRIVATE-response", text: "PRIVATE-output" };
                }
            );
            await withService(
                engine,
                async (_url, persistence, services) => {
                    const request = prepareOutcomeRequest(services);
                    if (kind === "completion")
                        persistence.assistant.completeRequest = () => {
                            throw new Error("PRIVATE-persistence-error");
                        };

                    await assert.rejects(consumeOutcomes(services, request, controller.signal));
                    const report = services.assistant.outcomes.snapshot();
                    const outcome = { validation: "validation_failure", cancelled: "cancelled", completion: "completion_failure" } as const;
                    assert.equal(report.runs.outcomes[outcome[kind]], 1);
                    assert.equal(report.runs.outcomes.completed, 0);
                    assert.equal(report.artifacts.none, 1);
                    assert.ok(!JSON.stringify(report).includes("PRIVATE"));
                }
            );
        }
    }
);

test(
    "recording failures preserve persisted success, original errors and available local work",
    async () => {
        const engine = outcomeEngine(
            async function* (_request, signal) {
                signal.throwIfAborted();
                yield { type: "completed", responseId: "PRIVATE-response", text: "Reply." };
            }
        );
        await withService(
            engine,
            async (_url, persistence, services) => {
                services.assistant.outcomes.record = () => {
                    throw new Error("PRIVATE-recorder-error");
                };
                const request = prepareOutcomeRequest(services);
                const events = await consumeOutcomes(services, request);
                assert.equal(events.at(-1)?.type, "completed");
                assert.equal(persistence.assistant.getRequest(request.requestId)?.status, "completed");
                const other = services.articles.createArticle({ title: "Independent", content: "Saved." });
                assert.equal(services.articles.getArticle(other.id)?.currentRevision.content, "Saved.");
                const controller = new AbortController();
                const original = new Error("PRIVATE-original-error");
                controller.abort(original);
                const failed = services.assistant.prepare(
                    {
                        kind: "new",
                        requestId: "second",
                        articleId: other.id,
                        authorMessage: "Hello",
                        scope: { kind: "article", baseRevisionId: other.currentRevisionId },
                    }
                );
                await assert.rejects(consumeOutcomes(services, failed, controller.signal), (error) => error === original);
            }
        );
    }
);
