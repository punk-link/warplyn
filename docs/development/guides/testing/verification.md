# Testing

Start with the smallest check that can fail for the change. Run commands from the repository root unless specified.

- **Documentation only** — inspect the diff and run `npm run docs:check` and `git diff --check`. Check generated paths and examples manually. Skip application checks unless code or configuration changes.
- **Product model** — run `npm run product:docs` then `npm run product:check`.
- **Code or configuration** — run [focused tests](#focused-tests), then the [applicable gates](#pr-comparison-and-final-verification).

## Commands

The targeted `project-style/no-inline-policy-limits` rule keeps policy bounds named at their domain
owners. Its [audit and limits](policy-limit-audit.md) describe covered callers and deliberate exceptions.

Local lint and core gates select commands from `scripts/verification/verification-commands.mjs`.
Keep paths, arguments and ordering there. Lint stops at the first failure; core attempts all static
checks independently and runs tests only when they pass. Extra lint arguments still reach its final
data-property check, as with the previous shell command chain.

Size and complexity checks share Git-aware source discovery across the whole repository: packages,
scripts, ESLint rules, site code, E2E and root configuration. They include tracked and nonignored
untracked JavaScript/TypeScript, including `.mts` and `.cts`, while ignored build outputs stay out.
Direct test-registration callbacks are exempt from function measurements, but nested helpers are
checked. Test/spec suite files retain the focused-suite file-length policy; their helpers still have
function limits. Review file size at 300 lines and fail at 350 for other source files.

Formatting-only changes and recognized moves preserve the function-size baseline. Review long
declarative mappings for separate responsibilities even when they pass. If cognitive complexity
cannot be measured, inspect nesting and control flow manually and disclose the missing measurement.
Cyclomatic complexity cannot verify the cognitive limit.

Line-length and architecture checks recognize `.js`, `.jsx`, `.mjs`, `.cjs`, `.ts`, `.tsx`, `.mts`
and `.cts`. Architecture checks retain their owning package and production/test boundaries. The
type-aware data-property check intentionally covers TypeScript under package `src`, `tests` and
`test-support` (`.ts`, `.tsx`, `.mts`, `.cts`), where project-service type information is available;
root configuration, site and repository scripts retain ordinary ESLint checks. All-source size checks
and changed-line checks keep their distinct comparison policies.

`project-style/multiline-list-layout` requires each argument, parameter, or object property on its own line
when its enclosing parentheses or braces span multiple lines. Opening and closing delimiters surround the items
on separate lines. Nested lists are checked independently; single-line lists remain compact. The rule autofixes
whitespace and works with the indentation rule. Arrays and destructuring follow the same item and
delimiter boundaries. Already compact and fully expanded arrays retain their layout. Partially wrapped
arrays compact when their elements are single-line, contain no comments or holes, require no preserved
parentheses, and fit the 160-character line limit; otherwise they expand. Multiline calls in arrays
always occupy separate entries. Comments, sparse-array holes, trailing commas and type annotations survive fixes.
When changing the rule, test nested lists, comments, elisions, parenthesized expressions, typed
destructuring and fix idempotence.

`project-style/no-inline-returned-constructor` warns about multiline constructors used directly as properties
of a returned object. Prefer a named variable when it improves composition readability. Extraction has no autofix
because evaluation order and scope need review. Warnings still fail commands using `--max-warnings 0`.

- `npm run verify:pr -- 83` checks PR #83 against its current GitHub base. Omit the number for the current branch’s PR. Requires authenticated GitHub CLI and `npx playwright install chromium`.
- `npm run verify:core` runs all static checks independently, then workspace and script tests if they pass. E2E runs separately.
- `npm run verify:browser` builds once and runs Chromium journeys against Vite preview. One worker isolates mutations to shared backend settings and data.
- `npm run verify:desktop` exercises development and packaged Electron builds. See [prerequisites](#electron-verification).
- `npm test --workspace <workspace>` runs one workspace’s tests.
- `npm run lint` checks changed JS/TS lines (160 characters), import boundaries and ESLint rules. Functions and constructors allow nine parameters. Structured TypeScript declarations and inferred or explicit object literals allow 20 data properties. Count inherited, intersected and spread keys once. Exclude methods and callable properties, including arrow functions and optional or nullable callbacks. Count members that can hold other non-callable data. Explicit lookup tables with an index signature or mapped key type via annotation or `satisfies` are exempt. Group by domain concept. Property checks cover whole modified functions including unchanged returns. Legacy violations outside modified functions and declarations do not block unrelated work.
- `npm run complexity:check` fails at cognitive complexity 16 or higher and reports scores 10–15 for review.
- `npm run server:architecture:check` checks production server layer and feature imports, provider package access, cycles, unresolved imports, and exception records.
- `npm run typecheck` checks the TypeScript project references.
- `npm run function-size:check` reviews functions at 40 body lines or 20 statements and limits new functions to 60 body lines and 25 statements. Existing oversized functions remain reported; added statements and crossing the line ceiling fail against the Git comparison. Blank/comment lines and nested bodies do not count toward the enclosing function. Test helpers are included; direct test registration callbacks are excluded. `complexity:check` includes this gate, and core runs it independently.
- `npm run product:impact -- <affected paths>` matches files, directories and their nested owners. Add `--full` after the separator for complete records.
- `npm run product:lookup -- <IDs>` returns exact capability and scenario records for space-separated IDs. Shared IDs return both kinds. Unknown IDs fail the command.
- `npm run docs:check` validates local Markdown links, named skills, source paths and npm scripts in agent instructions, skills and development docs.
- `npm run product:check` validates records, generated inventories and test markers. Contracts over 1,500 characters trigger a non-blocking review warning. Keep behavioral guarantees in contracts, examples and edge cases in scenarios, and implementation procedures in guides.

### PR comparison and final verification

`project-style/max-interface-methods` warns above 12 methods declared directly by an interface.
It counts overloads once and includes properties written with function types, including optional or nullable callbacks.
Inherited members, referenced callable type aliases, accessors, and call/construct signatures are excluded.
The limit is configurable through `{ max: 12 }`. Warnings still fail commands using `--max-warnings 0`.

Before push or handoff on a PR, run `npm run verify:pr` (core and browser) plus `--desktop` where required below. Without a PR run `npm run verify:core` and the additional gates below. Browser and desktop share a port, so run them sequentially.

| Changed behavior | Additional gate |
| --- | --- |
| UI, accessible names, navigation, or renderer-to-service journeys | `npm run verify:browser` |
| Electron IPC, preload, native integration, packaging, or desktop lifecycle | Package the app, then `npm run verify:desktop` |
| Shared renderer behavior used by desktop journeys | Both browser and desktop gates |

On Windows `verify:pr` packages Electron for `--desktop`. On Linux first install the package and use `WARPLYN_ELECTRON_EXECUTABLE` under `xvfb-run` as [below](#electron-verification).

`verify:pr` checks the branch, fetches the base if missing and reports candidate HEAD and working-tree status. It includes staged, unstaged and untracked work. Rerun after edits, commits, rebases or base changes. Push the same clean commit verified after the final commit.

Check both changed-code tools’ printed scope. Without refs they compare against HEAD, missing earlier branch commits. `BASE_SHA` alone compares the working tree against the merge base. To reproduce CI, read the failed step and set both `BASE_SHA` and `HEAD_SHA` to its exact commits.

CI Quality runs `npm run audit:shipped` for production dependencies including site analytics and the separately audited Electron runtime. High and critical vulnerabilities block the gate. Electron packaging tools are outside this runtime check. Required `verify` needs separate core and browser jobs to pass.
Browser builds shared contracts before service startup. `desktop-verification.yml` owns PR desktop checks,
retaining the `verify-windows` and `verify-linux` job identities. Both run Electron unit tests and build
platform packages; Linux also installs and validates Debian output and exercises AppImage journeys.
The platform `electron-windows.yml` and `electron-linux.yml` workflows own release publication only.
Report each gate, platform and skipped checks separately.

### Focused tests

The workspace runners differ. Appending a file to a script that already includes a test glob still selects the glob's tests.

Pure renderer logic tests opt into Node with `// @vitest-environment node`. Tests that exercise the DOM or editor rendering retain the default jsdom environment.

| Target | Command | Working directory |
| --- | --- | --- |
| Web | `npm test --workspace @skladno/web -- tests/workspace/EditorialWorkspace.persistence.test.tsx` | Repository root |
| Server or Electron | `npx tsx --test <relative-test-file.test.ts>` | `packages/server` or `packages/electron` |
| Shared | `node --import tsx --test tests/<relative-test-file.test.ts>` | `packages/shared` |
| Repository scripts | `node --test scripts/<workflow>/<name>.test.mjs` | Repository root |

Before shared tests, run `npm run typecheck` from the root to refresh exported contracts in `dist`. Tests execute TypeScript source through tsx. Select existing test paths and check the workspace's `package.json` if its runner changes.

Repository tooling is grouped by workflow in [scripts](../../../../scripts/README.md). Script tests stay beside
their owners; `npm test` discovers `scripts/**/*.test.mjs` recursively, including nested checks and release workflows.

Every package keeps tests in its `tests` directory, mirroring layer and feature paths under `src`; test-local helpers stay
beside those tests, and reusable fixtures live in `test-support`. Tests may import private implementation modules.
Each package has a separate `tsconfig.test.json`; production projects exclude test and fixture sources. Web test typechecking
includes renderer source in a no-emit project; other test projects reference their production project and emit into `dist-tests`.
Server production compilation excludes tests and fixture helpers. `packages/server/tsconfig.fixtures.json` builds reusable
development ports into `dist-test-support`; `tsconfig.test.json` typechecks server tests and white-box fixtures into `dist-tests`.
`packages/ai-evaluation` is a separate development workspace. Root typecheck covers every project.
Server and evaluation workspace test scripts select the `development` condition with tsx so testing ports use the same
source modules as white-box tests. For direct fixture-dependent tests use `npx tsx --conditions=development --test <file>`.
`npm run evaluation:boundaries:check` enforces test placement and the tooling dependency direction across packages.
TypeScript workspace builds clean their production output and reject emitted test, fixture or evaluation artifacts.
Desktop packaging excludes test sources, fixture directories and generated test outputs; inspect the packaged archive after changing those paths.

### Electron verification

Electron E2E keeps the desktop window hidden by default, with renderer background throttling disabled so automation can run without taking desktop focus. On Windows, run `npm run package:electron` before `npm run verify:desktop`; packaging builds both the web renderer and Electron. On Linux, run `npm run make:electron:linux`, install the resulting Debian package, then run `WARPLYN_ELECTRON_EXECUTABLE=/usr/lib/warplyn/Warplyn xvfb-run --auto-servernum npm run verify:desktop`, as CI does. Run the desktop gate again after rebuilding any changed production code.

Hidden desktop journeys use two workers with separate data and profile directories. The `native-dictionary` project runs its files serially because OS personal vocabulary is shared across profiles. Visible desktop runs use one worker. Use `npm run verify:desktop -- --workers=1` to compare serial timings.

For visible debugging in PowerShell, set `$env:WARPLYN_ELECTRON_TEST_HIDDEN = "false"` before running the tests, then run `Remove-Item Env:WARPLYN_ELECTRON_TEST_HIDDEN` to restore the default. The real native spelling-marker test requires this visible mode and remains separate from the deterministic synthetic correction test.

Browser E2E does not exercise Electron IPC, preload isolation, native dialogs, credentials, packaging, or shutdown. For changes to these paths, run the relevant Electron and server tests and the affected desktop scenario in the [release guide](../desktop/desktop-release-and-recovery-runbook.md). Report any desktop checks that could not be run separately from browser results.

### E2E failures

Journeys live under `e2e/browser/<feature>` and `e2e/desktop/<feature>`; reusable fixtures live in
`e2e/test-support/<runtime>`. Keep helpers with a single caller beside that scenario. See the
[E2E directory guide](../../../../e2e/README.md) for ownership and discovery commands. Both Playwright
configurations discover feature subdirectories recursively; native dictionary journeys remain serial.

Browser and desktop failures retain screenshots, traces, and error context under `test-results/browser` and `test-results/desktop`. CI uploads these directories on failure for seven days. Open a trace with `npx playwright show-trace <path-to-trace.zip>`. Use isolated test fixtures without provider credentials or private Author content.

Reproduce a failure with `npm run verify:browser -- <spec-file>` or `npm run verify:desktop -- <spec-file> --grep <test-name>`. Fix and rerun the focused scenario, then its full gate. Keep locators scoped to the intended control and its displayed accessible name; stored values can differ from display fallbacks. Synthetic spelling suggestions should not depend on dictionary downloads; dedicated dictionary journeys retain real initialization coverage. Increase timeouts only when evidence shows the operation is valid but slow.

## Deterministic AI tests

For opt-in live-model quality checks, cost controls, and local reports, see [Assistant evaluation](../ai/assistant-evaluation.md).

Provider tests use injected models, fetch implementations, or the deterministic E2E service. They require no API key or network call. Add fixtures at the narrowest existing provider or application boundary. Test stable domain events and safety behavior rather than SDK wording.

Browser Assistant E2E uses the deterministic engine in `packages/server/test-support/e2e-service.ts`. Keep `resolveAssistant`, the Editorial integration, capability execution, completion, and persistence in that fixture so browser tests exercise the production Assistant path. Assert the Author-visible result and the persisted Article or Revision after reload.
The desktop PR workflow also runs `playwright.electron.config.ts` against the packaged Windows app
to check the preload and IPC path, request failure, and restart recovery without a provider credential.

For an escaped Assistant regression, add a test that fails on the broken behavior and check one nearby variant, such as selection versus whole Article or tagged versus untagged input. Explain in the change why the previous checks passed.

Cancellation, malformed streams, provider failures, response-storage settings, and structured output must remain deterministic. Persisted generated output is asserted only after a valid completion.

## Product evidence

A test used as automated product evidence marks every protected scenario with `// Product scenarios: <scenario-id>, ...`. The checker rejects missing and unknown markers. Update `product-model/areas` only when capability, status, contract, persistence, or visible behavior changes.

## Manual verification

Automation does not replace visual, keyboard, screen-reader, provider-quality, or recovery checks when those are part of the change. Record the environment, result, and remaining checks without private Article content, credentials, local paths, or raw provider output.

Playwright uses `.e2e-data`, starts its own loopback service and web client, and removes no author-managed data. If a port conflicts, identify its process first. Stop only a task-owned process; coordinate with the user before stopping unrelated work.

## Test-change explanations

Before approval the local release command prints and saves `release-test-changes.md` under Git metadata, outside release notes. It explains test, fixture, snapshot and Playwright/Vitest configuration changes, including shifted expectations and potential lost coverage. It neither runs tests nor approves publication.

Like release notes, it uses local `OPENAI_COMMIT_GENERATION_KEY` and `gpt-6-luna` without CI setup. It sends changed test and `packages/` implementation patches to OpenAI with `store: false`, comparing the release record’s previous commit and exact source commit. Reports include source links and must acknowledge gaps from unusual filenames or unchanged helpers.

Oversized inputs stop collection and produce an unavailable report without partial analysis. `--manual` skips evidence collection and provider calls, records that no AI explanation ran and prompts manual diff review before normal approval and verification. Generation failures halt release preparation before approval or publication. Retry or use manual mode. Reruns regenerate explanations even for reviewed release notes.

