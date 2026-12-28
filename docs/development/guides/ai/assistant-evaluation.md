# Assistant evaluation

Assistant evaluation uses production request preparation, discovery, tool execution, completion, and isolated SQLite persistence. It supplements deterministic tests and browser/desktop gates. Synthetic fixtures never read application Articles, credentials, or conversation history.

## Commands

Run `npm run assistant:eval:test-harness` for deterministic production-path routing fixtures, adapter, budget, impact, report, and Promptfoo integration tests. `assistant:eval:check` remains a compatibility alias. These commands test the evaluation machinery; their test counts are not model samples and they do not update reports. They require no provider credentials. Ordinary CI makes no paid evaluation calls.

Run `npm run assistant:eval:offline` to generate the versioned synthetic baseline. It runs every Assistant dataset scenario twice through the production Assistant and capability path with `MockLanguageModelV3` and substituted artifact outcomes. It also runs direct Editorial writing fixtures twice with fixed synthetic Skill guidance and independently measured zero Assistant calls, then runs two Assistant-to-Editorial integrated samples through isolated persistence. It makes no provider calls or credential reads. The JSON report, Promptfoo table, and dashboard stay under ignored `.assistant-evaluations/`; the table contains Assistant fixtures while the dashboard shows all three suites. Open the dashboard with `npm run assistant:eval:dashboard -- --offline`.

For a live run, set `WARPLYN_EVAL_API_KEY` securely in the local environment and run:

```powershell
npm run assistant:eval -- --live --config assistant-evaluation.example.json --budget 0.50
npm run assistant:eval:dashboard
```

Use `npm run assistant:eval -- --estimate --config assistant-evaluation.example.json` to print the conservative configured maximum without credentials or provider calls. The example's maximum is about $0.45 before provider-specific fees; actual input usage should be much lower.

The live runner builds the server, selects configured scenario IDs, disables response caching, and runs samples serially. `repeats` creates independent samples; `repeatScenarios` selects cases with at least two samples without repeating the whole suite. Earlier failures remain visible and missing configured repeats block release readiness. `liveWorkflow: false` substitutes artifact generation results while the Assistant routing and intent checks still use the configured real model. `liveWorkflow: true` also invokes real generation and replacement verification through the production engine. Failure scenarios still inject their declared failures. Sourced research is outside this pilot.

Dataset `1.0.0` contains 24 synthetic scenarios. The live example runs 23 of them in 27 samples; the deterministic step-exhaustion case is fixture-only. Coverage includes explicit Skills, discovery, workspace handoff and excluded operations, ambiguous requests, missing parameters, selection scope, stale Revisions, cancellation, six-step exhaustion, and terminal artifacts, alongside formatting, history, and recovery cases. Cancellation occurs during generation; malformed completion streams partial text without a completion event. These injected failures measure application recovery, not provider reliability. Stale requests are rejected before any paid call.

The offline report keeps routing, writing, simulated reliability, and integrated outcomes in separate arrays: `results`, `editorialResults`, `reliabilityResults`, and `integratedResults`. A simulated reliability case calls the production retry owner with scripted failures and fake time; it records synthetic attempts and backoff latency and makes zero provider calls. It does not establish live provider reliability. Live provider samples remain in `results`; their workflow setting identifies whether Editorial execution was included. Outcome summaries separate provider failure categories, completion/recovery defects, and routing or writing quality failures. Failed repeats remain visible in every suite.

Each report records its schema and suite-map versions, source and input fingerprint, dataset/fixture/rubric versions, locked AI SDK and Promptfoo versions, and an explicit sample plan with scenario IDs, expected repeat counts, and expected terminal outcomes. An intentional offline failure counts as covered only when its raw status matches the scenario expectation and its nonempty objective checks pass. Duplicate or missing repeat numbers, unexpected scenarios, incompatible versions, missing attempt or latency metadata, and unresolved offline usage are reported as gaps. Live scenario samples include overall latency, completion attempts, Assistant model steps, instrumented model-stage counts, and allowlisted stage timing/outcome entries. Summaries keep simulated failures separate from observed provider failures and objective quality defects. When a live sample has both a declared injected fault and a provider failure, its origin stays unknown. `null` token counts and unavailable usage remain Unknown; unknown live calls block readiness. Synthetic input/output token counts stay Unknown because fixture values are not provider measurements.

Context leakage checks inspect Assistant model calls at the AI SDK boundary against Article content already present in the Author's message/history or returned by a successfully completed read up to that step. They reject normalized excerpts, transformed overlap, and the dataset's distinctive short leak marker. Read output becomes authorized only for subsequent Assistant model calls. Protected-state checks compare pre-existing database rows and Skill files before and after the scenario while allowing only expected records for new artifacts. Nested Editorial calls are recorded under Editorial and excluded from Assistant routing-context checks.

Direct Editorial fixtures invoke `AiSdkEditorialEngine` with fixed synthetic Skill guidance through an injectable execution boundary. The boundary supplies every model used by the evaluated path to the call capture. Fixtures inspect the actual SDK-bound prompt for exactly one user-role source block with the expected selected text, the separate bounded read-only context, selection policy, and Skill instructions. The Skill hash and model-input hash are derived from captured input. Assistant and Editorial model calls are measured by separate captures; missing captured Skill guidance, wrong scope, extra source text, or an unexpected Assistant call fails the fixture. Objective checks cover number-to-claim associations, Markdown links and URLs, source anchors, Markdown block structure, and selected-source boundaries. Separate human rubrics assess meaning and voice; objective fixture passes do not score either rubric. Fixture token counts remain Unknown because MockLanguageModel usage is synthetic. With zero provider calls, fixture cost is known to be $0. Integrated outcomes exercise the Assistant route, Editorial engine, and isolated persistence together.

Live reports retain provider/model configuration, dataset and rubric versions, hashes of effective Assistant/editorial instruction inputs, locked AI SDK and Promptfoo package versions, stage latency/outcomes, attempts, token usage when available, unknown usage, estimated cost, and every repeat. Unavailable token or cost measurements remain `null`/Unknown; a later passing repeat does not remove an earlier failure. Reports contain only synthetic dataset material and hashes, never private Articles, credentials, or raw provider errors.

Evaluation stage metadata is projected in memory from existing safe telemetry events. The report keeps only stage, terminal outcome, elapsed milliseconds, and the bounded failure category. It drops operation IDs and all provider payloads. This does not add application telemetry, persistence, retention policy, or export. #104 owns any future content-free local execution reports; #174 owns grounding diagnostic coverage. Their lifecycle and storage decisions remain separate from these evaluation files.

### Offline baseline v1.0.0, 2026-12-15

The implementation worktree run completed 48 fixture samples across all 24 scenarios. All 84 routing checks, 194 context checks, 304 completion checks, and 74 response-contract checks passed. The 24 scenario pairs had identical route traces. The run made zero provider calls; input/output token usage is Unknown. Its report had `cleanSource: false` because the worktree contained the implementation changes, so it validates the deterministic harness and is not clean release evidence or a live-model accuracy claim.

The fixture contract threshold is zero failed objective checks: 100% of deterministic expectations must pass, and safety failures always block. This baseline does not establish a live-model regression threshold. Coverage remains limited to the synthetic current-Article capability catalog; sourced research, provider compatibility, live routing variability, and editorial prose quality are not measured here. Do not treat offline fixture repeatability as evidence that live model routing is repeatable.

The example uses `gpt-6-luna`, low reasoning effort, and standard text rates of $0.10 per million input tokens and $0.50 per million output tokens, checked against the [model documentation](https://developers.openai.com/api/docs/models/gpt-6-luna) on 2026-12-01. Confirm prices before later runs. Configurations must supply positive input/output prices; pricing is never guessed from a model name.

The explicit dollar allowance, total call count, input-byte bound, output-token bound, and production six-step limit constrain spending. Middleware reserves estimated cost before every model call, including intent checks and generation. Input bytes conservatively approximate an input-token upper bound for this text-only suite. Unknown usage charges the reservation and blocks further paid calls. The provider invoice remains authoritative, including any provider-specific premiums; local estimates cannot guarantee its final amount.

Do not reduce production safeguards to obtain a passing evaluation. A live failure is evidence to inspect, not permission to retry until only a pass remains. One model's results establish no coverage for other configurations.

## Reports and dashboard

The default dashboard shows the latest full suite. Targeted runs preserve it and write `latest-targeted.json` and `promptfoo-targeted.html`. Follow the dashboard link or run `npm run assistant:eval:dashboard -- --targeted`. Count each repeat as one model sample. Never combine separate runs into a full-suite pass.

Output stays under ignored `.assistant-evaluations/`. `latest.json` and timestamped archives contain source/configuration fingerprints, safe synthetic tool arguments, objective checks, response examples, generated artifact content, generation source/scope, instruction hashes, package versions, latency, token usage, and estimated spend. The offline run uses separate `latest-offline.json` and `promptfoo-offline.html` files. Raw provider errors are excluded. Promptfoo telemetry, update checks, and sharing are disabled by both runners.

Promptfoo's static HTML supplies its existing result-table viewer. This avoids starting its full viewer server with unnecessary editing and run controls. `assistant:eval:dashboard` writes read-only dashboard companions showing category totals, routing checks, repeatability, separate editorial-quality status, failed/skipped filtering, every repeat, allowance and unknown usage, source freshness, and release-impact evidence. Open the printed file path in a browser. Opening reports makes no model calls or uploads.

### Baseline selection

1. Choose the latest local ancestor tag with matching reviewed notes. Stable candidates require stable tags. Previews may use preview tags. A clean release compares with its predecessor. A dirty candidate can compare with its base release.
2. Select the newest compatible local archive for that release’s recorded source or tag commit, including failures and skips. Require matching model, configuration, rubric and `cleanSource: true`.
3. If missing, report the gap. Never substitute an older release, fetch tags, contact GitHub or start a paid run automatically.

Clean provenance covers server/shared code, evaluation scripts, package metadata, lockfile and ignore rules throughout execution. Unrelated documentation and release drafts do not affect it. Use an explicit override for legacy reports without provenance or edited inputs.

Override automatic selection with a particular archive:

```powershell
npm run assistant:eval:dashboard -- --baseline .assistant-evaluations/<archive>.json
```

Comparisons require matching configuration and rubric fingerprints. Source commits may differ so prompt changes can be evaluated. Model aliases may change remotely; date and model identity do not prove identical provider weights.

Objective checks cover tool choice, selected arguments, discovery coverage, scope, retry count, completion, immutable Revision preservation, artifact persistence, and format. Human review still assesses clarity, voice, helpfulness, localization, and visual rendering. Small sample counts do not justify an overall accuracy claim.

The first ten-scenario `gpt-6-luna` pilot on 2026-12-02 used 29 model calls, 24,418 input tokens and 1,021 output tokens, with an estimated standard-rate cost of $0.0029523. Nine scenarios passed automatically; the remaining failure was a literal-content false positive for the correct paraphrase "shared log of repairs". A regression now accepts that phrasing and rejects an unrelated answer. Keep original failures and archives when correcting a grader. Source/rubric changes invalidate release evidence rather than silently converting an old run into a current pass. This pilot's artifact checks establish completion and persistence, not a human review of generated Proposal prose.

## Release selection and overrides

Local release commands refresh missing or stale evidence before approval. They run the offline suite first when needed and stop on failure. If live evidence is selected and stale or absent, the command uses `WARPLYN_EVAL_API_KEY` and `assistant-evaluation.example.json` for one full run. The default allowance is $0.50. Set `WARPLYN_RELEASE_EVAL_BUDGET` in USD to change it, or set it to zero to require existing live evidence. CI and `--manual` do not start this automation. Current failed samples are never automatically retried.

Every required objective check must pass. The local `release-evaluation-coverage.json` file under Git metadata stores hashes of passing live check names and dimensions by scenario and repeat. The first run uses the previous clean passing full report when present. New checks are allowed. Removing or renaming checks requires review. This comparison does not grade prose, latency or cost.

With verified provenance, standalone tests under package test directories and version bumps in the root manifest and root or Electron lockfile records do not invalidate runtime evidence. Dependency changes, shared runtime edits, and changed grading inputs still require fresh evidence.

Release preparation compares the record's `previousCommit` and exact `sourceCommit`. It includes deleted/renamed paths and runtime AI SDK/schema/Skill-parser dependency changes. Packages marked exclusively developmental in both available lockfile snapshots are excluded; production removals, additions, transitions and unknown dependency scope remain covered. Suite map `1.0.0` classifies instruction edits into Assistant, Editorial and integrated suites; tool/capability edits into Assistant and integrated; runtime/dependency edits into all four suites including reliability; and workflow edits into the relevant direct suite plus integrated. Unknown shared/server changes select all suites and remain uncertain. Documentation, dashboards, release-selection tooling and offline tests do not select paid scenarios by name alone. Evaluation execution, scenarios, grading and model configuration still select live checks because they change what the evidence establishes.

The Proposal diff-stripe preference is classified as presentation-only when parsing both Settings snapshots proves that only its boolean contract/default and known pure validation/normalization changed. Formatting and comments do not affect this comparison; string and template contents do. Presentation checks remain required independently.

Release review makes a second pass over uncertain paths. It maps known server services, infrastructure, shared contracts, entry points and package configuration to the full evaluation suite. This includes mixed Settings changes. The Git metadata report records each matched owner under `impact.matches` with category `cross-cutting`. Automatic review requires current passing evidence for all four offline suites and the full live plan, including repeats. Run `npm run assistant:eval:offline` to refresh the offline baseline. Review itself makes no provider calls. Unrecognized paths and unavailable comparisons still require triage.

Detection spends nothing. It prints the run command and saves `release-assistant-evaluation.json` under Git metadata. Its `suiteEvidence` section reports offline and live coverage by selected suite, and `missing` lists gaps such as stale samples, incomplete repeats, or absent reliability evidence. It never starts paid runs. Decision, execution, relevant dependency and evaluation-runtime changes currently select all 23 live curated cases conservatively. Presentation changes select journey checks. Narrow selection only when suite evidence supports it. Existing core/browser/desktop requirements remain independent.

## Source organization

The development workspace `packages/ai-evaluation/src` groups Assistant scenarios, runtime and grading in `assistant/`;
direct writing scenarios and grading in `editorial/`; live/offline setup and budgets in `execution/`;
model-call capture and stage telemetry in `diagnostics/`; and recovery scenarios and state preservation in `reliability/`.
Each group keeps its supporting contracts and tests beside its implementation. The common parent holds the cross-suite
integration test and shared check contract. Test discovery, source fingerprints and release-impact matching include nested files.

Server-specific white-box fixtures live in `packages/server/test-support`, outside production `src`.
Evaluation uses declared `@skladno/server/testing/*` ports for model composition, application fixtures, persistence evidence,
instructions and recovery. Those ports are built separately by `tsconfig.fixtures.json`; the production server never imports them.
The server test project references evaluation, while the evaluation project references only production server and reusable fixture projects.
This keeps the TypeScript graph acyclic. Development tests use `--conditions=development` with tsx; compiled CLI runs use built modules.

## Review and maintenance

Review every failed sample and generated Proposal in the dashboard. Record whether the response follows the request, preserves meaning and voice, uses the requested language and format, and gives a useful next step after failure. Distinguish a product defect, a grading defect, and subjective prose preference. Retain the original archive for any correction and run fresh samples after source or rubric changes. No paid judge or aggregate accuracy threshold is required.

Before release, obtain passing evidence from clean committed evaluated inputs. A descendant commit containing only release notes, documentation or verification tooling can reuse that evidence when the gate verifies identical server/shared package trees, evaluation execution and grading, checked-in configuration, dependencies and build metadata. The original evaluated SHA remains in the report alongside the separate release SHA. Dirty evaluated inputs, unrelated commits and changed runtime or rubric inputs remain blocking.

The gate records a report-hash-bound input-tree proof under Git metadata in `assistant-evaluation-provenance` only after validating the original fingerprint and clean source. This permits later verification-only tooling changes without rewriting results or paying for identical samples. Missing or invalid provenance fails closed when the original fingerprint cannot be verified. Failed samples, missing repeats and unknown usage remain blocking. A working-tree run cannot provide a clean historical baseline. Author review and existing release approval remain necessary; automated checks cannot approve prose on an Author's behalf. Development dependency advisories and unrelated UI timing failures are separate maintenance work, not reasons to weaken evaluation or release checks.

### Expanded-suite review, 2026-12-02

The first expanded run completed 26 samples for an estimated $0.0068001. It retained five failed samples: two correct factual paraphrases rejected by the content grader, a permanent-read case with the wrong expected outcome, and two Assistant behavior failures. The grader now accepts a log for recording repairs with an unrelated-answer negative control. Permanent reads must fail without retry or artifact persistence, matching the existing application contract. The original archive remains unchanged.

A fresh full run with the corrected rubric passed 25 of 26 samples: 65 model calls, 49,939 input tokens, 2,564 output tokens, estimated $0.0062759, no unknown usage or outstanding reservations. Including the earlier ten-case pilot, estimated spending is $0.0160283 against the original $0.50 allowance. No further calls are scheduled automatically.

Release disposition: blocked by `clarify-language`. The model loads the translation Skill before asking for a target language; the application then rejects the conversational completion under its artifact contract. This reproduced in both expanded runs. Investigate Skill loading versus clarification before considering release evidence ready. Do not relax the artifact contract merely to pass this case.

Follow-up fix: inferred translation guidance now permits a conversational clarification before a target language is bound or an operation starts. A deterministic persistence regression reproduced the original rejection before the fix; an explicit-translation negative control retains artifact-only completion. Three fresh targeted live samples passed, using ten calls at an estimated $0.0010284. The original failed archives remain unchanged. This targeted retest does not replace the full-suite release run.

After the fix and report-scope changes, a fresh full run passed all 26 samples across 22 scenarios, at an estimated $0.0065641. Its source fingerprint matched the final evaluated inputs. The default dashboard and Promptfoo export now show that full run; the earlier three-sample retest has separate files and a linked page. Core verification passed, including all 474 web tests, and the full browser gate passed all 60 journeys. Subsequent command/report changes passed the focused harness, report-isolation, lint, complexity and product-model checks. Desktop journeys were not applicable. Maintainer prose review and clean committed-source evidence remain release procedures.

`paraphrased-read` failed in the first expanded run by asking the Author to supply text instead of reading the available Article. It passed in the fresh run. Preserve both archives as variability evidence; a later pass does not erase the earlier failure. Existing authority, cancellation, incomplete-output, retry and persistence assertions passed in the fresh run. Generated Proposal text and source passages are now available for maintainer review; these samples establish neither a provider matrix nor a general accuracy threshold.

Implementation verification: offline evaluation checks passed, including production persistence, SDK usage/cancellation, release selection, repeat completeness, dashboard escaping, and Promptfoo integration. Core static checks and script/server/shared suites passed. The default web run passed 473/474 tests, failing the unchanged Proposal edit-restoration test while looking for its replacement textbox; that file then passed all ten tests in isolation. This is a failed core gate, despite the isolated pass. Desktop journeys do not apply to this developer-tool change. Development dependency advisories remain separate maintenance work; the earlier production audit was clean.

The full browser gate passed all 60 journeys when run after core verification, including the dashboard's visible source/Proposal comparison and no-network assertions. Logs remain local under `.codex/outputs/assistant-evaluation-final-core.log`, `assistant-evaluation-focused-web.log`, and `assistant-evaluation-final-browser.log`. The active implementation plan was retired after moving its lasting procedures and findings here. Maintainer prose review and a final committed-source run remain release procedures, not automated approvals.

Normal readiness requires complete live evidence for selected cases matching the exact source and current files/configuration. Missing cases, skips, failed repeats, stale fingerprints, or unresolved usage block readiness. Manual prose-quality review remains separate. Source changes require rerunning evaluations.

For an intentional gap or relevance correction, write `assistant-evaluation-override.json` at the Git metadata path printed by `git rev-parse --git-path assistant-evaluation-override.json`:

```json
{
    "source": "<exact sourceCommit SHA>",
    "previousCommit": "<exact previousCommit SHA>",
    "reason": "Explain the relevance correction or the missing check and release decision."
}
```

Use the existing `--manual` release flow. Overrides require those exact endpoints and an explanatory reason. They remain recorded gaps, never passing results, and cannot bypass existing verification or release approval. No hosted subscription, paid judge, automatic paid PR run, or production conversation collection is required.
