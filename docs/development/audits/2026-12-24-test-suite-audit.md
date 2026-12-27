# Test suite audit - 2026-12-24

Issue: [#166](https://github.com/punk-link/warplyn/issues/166).
Baseline: `b3987d95c1823594c0924159782ed6e90b1ff236` on
`fix/refactoring-verification`. Earlier results from `bd3c2c8` are excluded.

This is the historical reduction/partial-overlap pass. The later
[structural follow-up](2026-12-24-test-structure-follow-up.md) records subsequent
ownership moves, scenario splits and their separate measurements.

## Outcome and scope

One executed case was removed. Six independent landing cases were retained
while consolidating their localized DOM setup. No production behavior,
dependencies, runner selections, skip conditions, static checks or product
capabilities changed. The benefit is clearer tests and less repeated setup;
the original compile-time fixture examples remain outside runtime registration.

The subsequent partial-overlap pass implements six fixture/lifecycle changes:
counted recovery failures, shared SDK errors across recovery and stream callers,
fresh stream frames, runner-managed native deletion cleanup, completed Fact Check
fixtures, and isolated Timeline animation mocks. All independent case names,
branch inputs and safety assertions remain. The [117-pair ledger](2026-12-24-partial-overlap-pairs.md)
identifies every original candidate by baseline location and name, including all
18 assertion subsets, 72 within-file pairs and 45 between-file pairs. Sixty-four
pair references touch actually edited fixtures; this is fanout across pairs,
not 64 refactors or removed cases. The other 53 retain overlap with explicit
boundary reasons. Remaining assertions are not claimed to be deduplicated.

Paired focused execution used temporary copies of the four affected Node suites,
with original HEAD and current bodies importing the same checkout dependencies.
Both runs passed 39 cases with zero skips: 3.510725 seconds before and 3.508225
seconds after. This is no meaningful runtime improvement. Timeline separately
passed all 18 cases. Fixture extraction improves maintenance; it does not reduce
case count or justify sharing mutable state or skipping scenario execution.

[Semantic review](2026-12-24-test-suite-dispositions.md) records actual behavior
owners and ambiguous overlap decisions. The baseline contains 367 test/spec
sources, including the browser dashboard's `.spec.mjs`, which a TypeScript-only
spec glob misses. All remaining suites are accounted for in 35 behavior-boundary
groups; the review method and its static-analysis limits are explicit.

A repository-wide TypeScript AST scan also compared all 1,327 registered test
callback bodies across the 366 remaining sources. It tokenized bodies with
trivia skipped, preserving literal values and identifiers, and found no exact
duplicate bodies. This searches entire bodies rather than names, but does not
detect semantic equivalence or count parameterized runtime expansions.

## Removal and survivor mapping

| Removed case, overlapping assertions or consolidated file | Reason and surviving protection |
| --- | --- |
| Google Analytics candidate: keep unchanged | The existing [built-site check](../../../scripts/site/check-site-metadata.mjs) inspects each shipped page's reachable module graph for the measurement ID and loader. It does not cover the development-mode guard or every source-level inline-counter prohibition. The complete original [Google tests](../../../scripts/site/google-analytics.test.mjs) therefore remain, including source wiring, initialization once, explicit download events, Do Not Track and Global Privacy Control. Similar-looking source assertions were not removed without complete equivalent protection. Zero cases or assertions removed. |
| Assistant: `describes source-neutral Skills and capability-run transport fixtures` | Its three runtime assertions compare locally created values with their own construction; no production validator or transport is invoked. The [shared event validator tests](../../../packages/shared/tests/assistant/contracts/assistant.test.ts) retain actual safe/unsafe event checks. Production typed uses remain in [HTTP client](../../../packages/web/src/application/http/article-client.ts), [preload bridge](../../../packages/electron/src/presentation/preload-bridge.ts) and [Assistant route](../../../packages/server/src/presentation/routes/assistant-route.ts). All six original `satisfies` examples now remain in `createAssistantContractFixtures`, a typechecked builder outside runtime test registration in the same included file. |
| Separate landing localization source | Both named cases moved intact into [landing languages](../../../scripts/site/landing-languages.test.mjs). This is zero case reduction. Three loops formerly rendered and parsed the same 11 landing locales; they now share one read-only localized DOM per language, closed after the suite. The duplicate reflected image-alt assertion is removed; the existing attribute assertion preserves the same nonempty catalog value. English catalog data and each loop's fixture are reused. All six cases and 73 distinct assertions remain. |

Product impact ran before the shared-test deletion and landing consolidation. It
returned no scenarios for the scripts. Shared impact returned
`application.local-service-client-contract`, `application.electron-secured-window`
and `cross-cutting.malformed-health-rejected`; lookup confirmed their actual
evidence remains in unchanged client, window policy and health suites.
`npm run product:check` passed without evidence-link or capability changes.

Impact also ran before the partial fixture cleanup. Relevant recovery, deadline,
streaming-block handoff and model-execution-policy records were looked up;
their test markers, independent scenario inputs and outcome assertions remain.
No capability contract or persistence owner moved.

## Why broader candidates remain

- Browser downloads/filechooser, native dialogs/IPC, native cancellation and
  unreadable paths, restart recovery and built-file parser workers are separate
  failure boundaries. Codec fidelity tests cannot replace these integrations.
- Node shortcut policy and DOM key interception exercise different environments.
- Article conflict payload identity, failed Revision saves stopping title work,
  and invalid Settings preventing writes remain distinct from generic Result
  constructors and HTTP error serialization.
- Landing metadata/catalog checks cannot establish accepted/rejected editorial
  example semantics. All six named cases remain. Unsupported languages,
  uncatalogued copy and unknown Plans messages retain independent failure paths.
- Linux launcher configuration, workflow sandbox restrictions and release
  acceptance checks retain protections unavailable from Windows packaging.
- Model retry policy, SDK option propagation, stream replay safety, shared
  budgets and persisted completion are different boundaries. Zero/configured
  retries in streaming and structured generation remain independently tested.
- Recovery, immutable history, stale output, privacy allowlists, credentials,
  migrations, accessibility, localization and native behavior remain represented
  at their existing layers. UI class assertions were not removed merely because
  they resemble implementation: typography and semantic surface checks still
  protect explicit presentation requirements absent equivalent visual evidence.

The approximately 50% target would require removing about 728 executed cases.
This pass establishes only one defensible case removal, about 0.07% of the
1,456 baseline executed cases including browser and desktop. No cases were
combined into large tests or hidden in loops to inflate that reduction.

## Runner measurements

Environment: Windows 11 Pro 10.0.26300 x64; Intel i7-12700H, 20 logical CPUs;
Node 26.13.0; npm 11.20.0; Playwright 1.65.0; Vitest 4.1.10. Web uses four
workers, browser one, hidden desktop two with a serial native-dictionary project.
No provider credentials or live model execution are required.

Before measured `npm test` and browser, then Windows packaging and desktop. After used
`npm run verify:core`, then browser and desktop. Times below are each runner's
own reported elapsed duration. They are single samples, not benchmark medians;
cache warmth and concurrent read-only audit work limit performance conclusions.
The baseline browser build briefly overlapped the end of web unit verification;
the final browser gate ran after core. Browser timing therefore is not a strict
before/after performance comparison. No aggregate speedup is claimed.

| Runner | Input files before -> after | Discovered cases before -> after | Passed before -> after | Skipped before -> after | Seconds before -> after |
| --- | --- | --- | --- | --- | --- |
| Repository scripts | 52 -> 51 | 189 -> 189 | 189 -> 189 | 0 -> 0 | 91.614 -> 98.451 |
| Electron units | 30 -> 30 | 99 -> 99 | 99 -> 99 | 0 -> 0 | 6.261 -> 7.857 |
| Server units/integration | 127 -> 127 | 578 -> 578 | 576 -> 576 | 2 -> 2 | 48.024 -> 66.619 |
| Compiled shared | 15 -> 15 | 39 -> 38 | 39 -> 38 | 0 -> 0 | 0.458 -> 0.506 |
| Web | 104 -> 104 | 477 -> 477 | 477 -> 477 | 0 -> 0 | 149.750 -> 136.020 |
| Browser Chromium | 27 -> 27 | 60 -> 60 | 60 -> 60 | 0 -> 0 | 240 -> 204 (both rounded) |
| Windows desktop | 12 -> 12 | 17 -> 17 | 16 -> 16 | 1 -> 1 | 186 -> 168 (both rounded) |

Input file counts are the runner glob/configuration source inventory, not a
separate Node reporter file-event census. Web also reported 104 executed files.
Node counts come from runner summaries, including skips and file-wrapper tests;
they are not inferred by counting `test()` calls. Parameterized and loop cases
retain the runners' own accounting. Core additionally ran 53 instruction tests
successfully in 8.329 seconds; that is a repeated subset of server tests and is
excluded from unique suite totals. Its before duration was not measured.

Across the primary runners, discovered cases changed from 1,459 to 1,458;
executed/passing cases changed from 1,456 to 1,455. All three skips are unchanged.
The reduced file count comes from landing setup consolidation, not case deletion.

## Test-source size

Tracked test/spec sources only; helpers, fixtures, generated `dist` and this
report are excluded. UTF-8 bytes normalize CRLF to LF; lines exclude the final
trailing newline. This avoids treating Windows checkout formatting as cleanup.

| Area | Files before -> after | Lines before -> after | Bytes before -> after |
| --- | --- | --- | --- |
| Scripts | 52 -> 51 | 7,095 -> 7,105 | 327,792 -> 327,424 |
| Shared | 15 -> 15 | 773 -> 768 | 37,994 -> 37,622 |
| Server | 127 -> 127 | 20,671 -> 20,653 | 953,662 -> 951,394 |
| Web | 104 -> 104 | 14,093 -> 14,091 | 733,251 -> 732,644 |
| Electron | 30 -> 30 | 3,641 -> 3,617 | 168,019 -> 167,647 |
| E2E | 39 -> 39 | 4,471 -> 4,471 | 255,227 -> 255,227 |
| Total | 367 -> 366 | 50,744 -> 50,705 | 2,475,945 -> 2,471,958 |

The new shared SDK-error helper adds 25 lines and 662 normalized bytes outside
the test/spec glob. Including that extraction, the current total is 50,730 lines
and 2,472,620 bytes: a net reduction of 14 lines and 3,325 bytes from baseline.

## Regression evidence and platform limits

Three isolated fault injections used temporary copies outside tracked work:

1. Removing the Google privacy guard produced two failures: Do Not Track and
   Global Privacy Control. Initialization still passed. The unchanged production
   module passed all three tests afterwards.
2. Replacing the measurement ID in the reachable built asset made the existing
   site check fail with its missing-ID assertion. Restoring exact original bytes
   made it pass again. Fresh site build and checks covered all 407 public pages.
3. Changing the restored compile-time fixture's Skill source to a number in an
   isolated compiler host produces TypeScript error 2322. The unmodified fixture
   builder passes typecheck without registering a runtime case.

Final focused shared, landing and analytics verification passed 12 cases after
refreshing compiled output. All six original compile-time fixture examples are
retained outside runtime registration.
Final core passed all static checks, 53 instruction tests and every workspace
runner with the analytics checks retained.
Some test fixtures deliberately print `FAIL` and Git errors while asserting
failure handling; the final runner and gate summaries passed.

The server skips remain POSIX owner-only directory permissions and opt-in native
Linux credential isolation. Injected Linux Secret Service tests pass on Windows
but are not native Linux evidence. Desktop skips its real native spelling-marker
scenario in hidden mode. Linux Debian/AppImage execution, native Linux credential
storage, visible spelling-marker verification and broader manual accessibility
or live provider-quality checks were not performed.

Final browser verification passed all 60 journeys after final core. Final desktop
verification passed 16 cases with one skip against the successfully packaged
Windows build freshly packaged after this pass. The unchanged original analytics suite also
passed a final focused recheck together with all six landing cases.

The final partial-overlap pass reran core, browser, Windows packaging and desktop
sequentially. Logs with the `partial-` prefix remain outside tracked work in the
baseline temporary run directory; earlier `review-` logs are superseded. Core
passed every static check, 53 repeated instruction cases and all workspace
runners. Browser passed 60; desktop passed 16 with the unchanged hidden-mode
skip. Final product, documentation and whitespace checks passed.
