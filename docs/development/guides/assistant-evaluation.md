# Assistant evaluation

Assistant evaluation uses production request preparation, discovery, tool execution, completion, and isolated SQLite persistence. It supplements deterministic tests and browser/desktop gates. Synthetic fixtures never read application Articles, credentials, or conversation history.

## Commands

Run `npm run assistant:eval:test-harness` for offline adapter, budget, impact, report, and Promptfoo integration tests. `assistant:eval:check` remains a compatibility alias. These commands test the evaluation machinery; their test counts are not model samples and they do not update live reports. They require no provider credentials. Ordinary CI makes no paid evaluation calls.

For a live run, set `WARPLYN_EVAL_API_KEY` securely in the local environment and run:

```powershell
npm run assistant:eval -- --live --config assistant-evaluation.example.json --budget 0.50
npm run assistant:eval:dashboard
```

Use `npm run assistant:eval -- --estimate --config assistant-evaluation.example.json` to print the conservative configured maximum without credentials or provider calls. The example's maximum is about $0.45 before provider-specific fees; actual input usage should be much lower.

The runner builds the server, selects configured scenario IDs, disables response caching, and runs samples serially. `repeats` creates independent samples; `repeatScenarios` selects cases with at least two samples without repeating the whole suite. Earlier failures remain visible and missing configured repeats block release readiness. `liveWorkflow: false` substitutes artifact generation results; the Assistant and intent checks remain live. `liveWorkflow: true` also invokes real generation and replacement verification through the production engine. Failure scenarios still inject their declared failures. Sourced research is outside this pilot.

The curated suite contains 22 scenarios and the example runs 26 samples. It covers discovery, similar tools, clarification, unsupported actions, transient and permanent reads, failed/incomplete/cancelled generation, stale Revisions, selection boundaries, conflicting Skill guidance, explicit Skills, ambiguous and paraphrased requests, conversation references, Spanish/Russian replies, and Markdown lists. Cancellation occurs during generation; malformed completion streams partial text without a completion event. These injected failures measure application recovery, not provider reliability. Stale requests are rejected before any paid call.

The example uses `gpt-6-luna`, low reasoning effort, and standard text rates of $0.10 per million input tokens and $0.50 per million output tokens, checked against the [model documentation](https://developers.openai.com/api/docs/models/gpt-6-luna) on 2026-12-01. Confirm prices before later runs. Configurations must supply positive input/output prices; pricing is never guessed from a model name.

The explicit dollar allowance, total call count, input-byte bound, output-token bound, and production six-step limit constrain spending. Middleware reserves estimated cost before every model call, including intent checks and generation. Input bytes conservatively approximate an input-token upper bound for this text-only suite. Unknown usage charges the reservation and blocks further paid calls. The provider invoice remains authoritative, including any provider-specific premiums; local estimates cannot guarantee its final amount.

Do not reduce production safeguards to obtain a passing evaluation. A live failure is evidence to inspect, not permission to retry until only a pass remains. One model's results establish no coverage for other configurations.

## Reports and dashboard

The default dashboard shows the latest full suite. Targeted runs preserve it and write `latest-targeted.json` and `promptfoo-targeted.html`. Follow the dashboard link or run `npm run assistant:eval:dashboard -- --targeted`. Count each repeat as one model sample. Never combine separate runs into a full-suite pass.

Output stays under ignored `.assistant-evaluations/`. `latest.json` and timestamped archives contain source/configuration fingerprints, safe synthetic tool arguments, objective checks, response examples, generated artifact content, generation source/scope, latency, token usage, and estimated spend. Raw provider errors are excluded. Promptfoo telemetry, update checks, and sharing are disabled by the runner.

Promptfoo's static `promptfoo.html` supplies its existing result-table viewer. This avoids starting its full viewer server with unnecessary editing and run controls. `assistant:eval:dashboard` writes a read-only `dashboard.html` companion showing category totals, failed/skipped filtering, every repeat, allowance and unknown usage, source freshness, and release-impact evidence. Open the printed file path in a browser. Opening reports makes no model calls or uploads.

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

Release preparation compares the record's `previousCommit` and exact `sourceCommit`. It includes deleted/renamed paths and runtime AI SDK/schema/Skill-parser dependency changes. Packages marked exclusively developmental in both available lockfile snapshots are excluded; production removals, additions, transitions and unknown dependency scope remain covered. A deterministic mapping selects decision, execution, presentation, dependency, evaluation, or uncertain impact. Documentation, dashboards, release-selection tooling and offline tests do not select paid scenarios by name alone. Evaluation execution, scenarios, grading and model configuration still select live checks because they change what the evidence establishes.

The Proposal diff-stripe preference is classified as presentation-only when parsing both Settings snapshots proves that only its boolean contract/default and known pure validation/normalization changed. Formatting and comments do not affect this comparison; string and template contents do. Mixed Assistant settings changes, unfamiliar expressions, invalid syntax and unavailable snapshots remain uncertain. Other unknown shared changes and unavailable comparison evidence still require triage. Presentation checks remain required independently.

Detection spends nothing. It prints the run command and saves `release-assistant-evaluation.json` under Git metadata. Decision, execution, relevant dependency and evaluation-runtime changes currently select all 22 curated cases conservatively. Presentation changes select journey checks. Narrow selection only when suite evidence supports it. Existing core/browser/desktop requirements remain independent.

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
