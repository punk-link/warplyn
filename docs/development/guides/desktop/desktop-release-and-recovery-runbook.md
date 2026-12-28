# Desktop release and recovery runbook

Use for stable and preview builds on Windows 11 x64 and [supported Linux systems](../../evidence/desktop/linux-installed-acceptance.md). See [update policy](../../reference/desktop-release-and-update-policy.md) for channels and assets, [data compatibility](../../reference/local-data-compatibility-and-recovery.md) for restore boundaries and [past acceptance](../../evidence/desktop/desktop-release-evidence.md) for historical results.

## Release checklist

1. Follow [development setup](../workflow/development-setup.md). Start on clean `main` with authenticated GitHub CLI and `npm ci`. Never dispatch against inherited Skladno tags.
2. Run [core, browser and packaged desktop gates](../testing/verification.md#pr-comparison-and-final-verification), `npm test` and `npm run build`. Confirm lint, typecheck and product checks passed. Run [accessibility acceptance](../testing/accessibility-release-walkthrough.md). Link unresolved blockers to issues and record an explicit release decision.
3. Run the checks below on disposable profiles. Record versions, architecture, OS, browser, commands, outcomes, defects and outstanding checks. Exclude secrets, private paths, Article content, databases and raw traffic.
4. Review [Assistant evaluation selection](../ai/assistant-evaluation.md#release-selection-and-overrides). Local releases refresh stale evidence automatically. Set `WARPLYN_EVAL_API_KEY` for required live checks. The default live allowance is $0.50. Set `WARPLYN_RELEASE_EVAL_BUDGET=0` to disable automatic paid runs. Review [test patch disclosure](../testing/verification.md#test-change-explanations) before automation. Test review sends patches separately from release notes.
5. Review and publish the candidate, then test the installed update. For legacy announcement gates use the [migration plan](../../plans/company-and-product-migration.md).

## Clean-profile manual author journey

Use a new empty `WARPLYN_DATA_DIR` and synthetic material. For browser checks run `npm run dev` and open `http://localhost:5173`. Use disposable credentials outside version control for authorized AI checks. Without credentials run offline steps and record omissions.

1. Open General, Key bindings, AI, Publishing and Data & backups. Choose a private backup folder. Create `Release check`, save a Revision and verify Draft checkpointing.
2. Request an improvement. Verify unchanged text until Proposal acceptance. Acceptance and restoration of the original must each append a Revision. Fact Check must return advisory sourced Findings without editing.
3. Accept Spanish and German translations as independent linked Articles. Edit and save the source. Both must show Outdated and warn on opening without changing text or history.
4. Regenerate Spanish, review **Update existing translation** and confirm the named target. Preserve title and both Revisions. Only Spanish becomes Current. Restore its previous Revision and expect Outdated.
5. Repeat with a retained target Draft and source edits during generation. Neither may overwrite accepted work. Cancel a batch and check queued work stops while completed results remain. Adding another translation must preserve existing ones.
6. Copy Markdown and plain text from the Status Bar without publishing. Restart and verify writing, history, Settings and backup policy.

## Article file acceptance

- In Windows and Ubuntu packaged apps, verify real open/save/cancel dialogs, overwrite confirmation, unreadable input, unwritable destinations, Unicode filenames and content, whole historical Revision export, and restart recovery.
- In the browser, verify picker cancellation and reselection, download preferences, later download-manager cancellation, and accurate download-started feedback.
- In both runtimes, verify header and Library file actions, Tab/Shift+Tab focus areas, screen-reader names and notifications, and collapsed/responsive Article and Revision controls.
- Repeat import/export in Markdown, HTML, DOCX and RTF with paragraphs, bold/italic, nested lists, numbering starting above one, links, quotes, code and Unicode. Check native Save As file-type selection and matching extensions. Open DOCX and RTF exports in Word or LibreOffice, then import independently created files. Confirm supported text remains editable, complex page layout can simplify, and cancelling the import review leaves the current Draft intact.

## Recovery drill

**Restore replaces the active database. Use only the disposable profile.**

1. Create a manual backup after saving test state. If creation fails, leave active data intact, check permissions and retry. Browser backup requires directory-picker support and retained access. Check automatic retention preserves manual backups.
2. Change test data. In Data & backups choose **Restore a backup** from the configured folder. Verify filename and replacement warning before confirming. Expect Electron restart or browser reload after service recovery.
3. Compare Articles, Revisions, Drafts, Assistant history, style data and Settings with the snapshot. Try an incompatible snapshot and verify active data survives. Record the synthetic backup filename and result.

## Desktop acceptance scenario

Run the clean-profile journey on each installed package. Fail for history loss, silent edits, credential exposure, failed recovery, installer changes to `.warplyn` or renderer access to Node, files, databases, credentials or unrestricted IPC.

- Verify one shared React renderer over local IPC without an HTTP server. Relaunch must focus the existing window. Check both themes, keyboard access, folder reveal, system-browser HTTP(S) links and blocked file/custom schemes.
- Add a managed key, test before and after restart, then remove the inactive connection. Verify OS-only storage. Retry without credentials, offline and with cancellation. Expect safe guidance and no incomplete changes.
- Close before checkpoint delay and verify Draft recovery. Force a conflicted or unwritable checkpoint. Test return to editing and explicit quit without saving. After restart, upgrade and reinstall verify Articles, history, Drafts, Settings, Findings and completed replies.
- Cancel **Delete all local data** and verify no change. Test **Create backup and delete**, exit, removal of only the disposable directory and empty restart. Uninstall separately with populated data and verify unchanged files before cleanup.

### Windows

Build unpacked with `npm run package:electron` or Squirrel.Windows with `npm run make:electron`. Check unsigned SmartScreen behavior, Desktop and Start menu shortcuts, Explorer reveal and Windows Credential Manager. Keep environment credentials available without installer-created `.env` files.

### Linux

Run `npm run make:electron:linux` and `node scripts/desktop/validate-appimage.mjs`. Check AppImage and checksum alongside Debian. Use WSL only for automation.

- Install the Debian package on Ubuntu 22.04 x64 GNOME. Check launcher, dialogs and GNOME Keyring or Secret Service. Locked or missing keyrings must allow editing and environment credentials. Verify manual package-manager upgrades and permitted About checks. Never invoke Squirrel or autoUpdater on Linux.
- Test AppImage on Ubuntu 22.04.5, Ubuntu 24.04 and Fedora 43 x64 GNOME. Verify FUSE, dependencies, sandboxing, writable replacement folder and optional integration pointing to the stable image path. Record hashes, session, keyring, spelling, accessibility, dialogs and recovery before extending support.

### Spelling changes

Use visible Windows and Linux packages with synthetic prose. Run the native Russian suggestions scenario with `WARPLYN_ELECTRON_TEST_HIDDEN=false` per [Electron verification](../testing/verification.md#electron-verification). The injected menu fixture cannot establish native detection or keyboard behavior.

- Check underlines, mouse and keyboard menus, screen-reader feedback, focus/caret, undo/redo, Draft restart, Revision save and Proposal staleness. Exclude code and raw URLs while checking readable links.
- Prepare regional dictionaries, retry initialization failures, restart offline and switch Article language. Only its dictionary or system fallback should activate. Test narrow and desktop Settings, menu and Settings word changes, partial bulk failures, restart and restore isolation. Remove test words including Windows OS entries.
- Inspect dictionary destinations and metadata for the shipped Electron version. Article text and personal words must stay local.

### Telemetry

Set GitHub Production `WARPLYN_POSTHOG_PROJECT_KEY` to the approved public capture key only. Verify missing configuration blocks telemetry-enabled builds. Check the fixed US batch endpoint, opt-out across restart, re-enable, offline handling and shutdown with pending Draft. Verify payloads, access, retention and IP handling only in an authorized environment. See [runtime privacy](../../reference/runtime-privacy-and-network-policy.md#release-analytics-review).

## Prepare and publish

**Approval starts verification and can publish a release.** Use comparison mode for a nonpublishing review.

Local core verification compares the checkout with the fetched `origin/main`, including unpushed commits and pending edits. The script pushes the reviewed version commit to `main` first and waits up to 30 minutes for the Quality and Site push runs on that exact commit. Core, Browser, Verify and Site build must all succeed. The script checks that local and remote tips still match before pushing the tag. GitHub checks the tag's commit again before packaging and publication, including manual dispatches.

If CI fails or times out, the version commit can already be on `main` without a tag. Inspect the run. After a transient failure, rerun the affected GitHub jobs and use `npm run release -- --resume` or `npm run release:preview -- --resume` from the same clean checkout and commit. This rechecks CI without another version bump. If the code needs changes, prepare a new reviewed release after fixing them. Never move a published tag.

| Purpose | Command |
| --- | --- |
| Compare current tree including local edits | `npm run release -- --compare v0.7.0` |
| Next stable patch or explicit version | `npm run release` or `npm run release -- 1.2.3` |
| Next preview or specified base | `npm run release:preview` or `npm run release:preview -- 1.2.3` |
| Fill draft locally without generation | `npm run release -- --manual` |

Both channels accept comparison and manual options. Comparison saves unreviewed evidence under Git metadata in `release-notes-preview.json`. For generation set `OPENAI_COMMIT_GENERATION_KEY` only in the release terminal. OpenAI receives bounded source diffs and commit evidence with storage disabled, excluding binaries, credentials and test data. Override `gpt-6-luna` via `OPENAI_COMMIT_GENERATION_MODEL` only with Responses, structured output and medium reasoning support.

Automatic generation uses cascade review, including for small releases. Every source batch is reviewed. Internal findings such as behavior-preserving refactors stay in the review checkpoints and are excluded from wording. Other findings from the same commit remain eligible. An internal-only comparison yields maintenance-only notes without a wording request. One evidence policy excludes dependency lockfiles (including npm shrinkwrap, Yarn, pnpm and Bun), generated code, build outputs, caches, test reports, snapshots, source maps and generated inventories before reading patches. The same policy covers committed, pending, untracked and commit-history evidence. This keeps review focused on shipped writing behavior and reduces irrelevant provider input. Authored source, dependency manifests, runtime configuration, product records and public guides remain eligible. Lockfile-only transitive changes do not establish release-note or security claims; those need source, manifest or product evidence. Literal locale messages and product capability records are compacted deterministically, with unsupported formats retaining raw evidence.

Large diffs and histories split at hunk or line boundaries, with oversized lines split losslessly. Each chunk has a short comparison-local evidence ID, content fingerprint, path, section and part number. Reviewers classify findings and exclusions before drafting wording. Up to eight ordinary highlights per batch go directly to wording, with supported fixes first. Batches take turns filling the 120,000-character findings budget. Security findings and documented advisories take priority outside the per-batch cap. If security evidence alone exceeds the budget, preparation stops. Exact Git renames and formatting-only JSON changes use compact descriptions during review. Verification retains original patches. Final entries and security reasons are checked against cited source chunks and product contracts. A failed claim check or synthesis omission (including dropped security classification or missing evidence) triggers one automatic wording correction with specific feedback and required security evidence IDs, reusing completed source reviews. Repeated contradictions or missing shipped-fix evidence stop with targeted guidance. These checks support Author review and do not approve publication.

Unfinished reviews, missing evidence coverage and provider-truncated output automatically trigger smaller reviews. Multi-chunk groups split in two; single source chunks split losslessly with original evidence IDs and excerpt offsets. Partial findings are discarded. Missing surrounding context is recorded as uncertainty rather than unfinished work. A parent review succeeds only after all children complete, and final claim checks still retrieve the original source chunks. Subdivision stops after twelve levels or when a single excerpt is at most 1,024 characters; persistent failure identifies the reduced review for retry. Authentication and refusals do not trigger subdivision.

Evidence and commit citation fields are restricted to the exact IDs supplied in each request. Before saving a draft checkpoint, check each entry and the security reason separately. Each cited commit must appear in a finding that cites at least one of the claim's evidence IDs. A mismatch triggers citation correction even after a wording retry. Larger citation sets use exact-match patterns instead of large enum arrays. Source fingerprints and file paths are not citation IDs. Repeated identical citation IDs are deterministically deduplicated in first-occurrence order before validation and checkpointing, including findings, entry evidence and security evidence. This requires no model retry and preserves every distinct ID, claim and uncertainty. Unknown citations remain invalid. If a response still contains invalid citations, regenerate once from the unchanged original evidence with explicit citation guidance. Discard the rejected output rather than guessing references or deleting unsupported findings. Persistent citation errors trigger subdivision when possible, within the same request and concurrency budgets; other evidence-integrity failures remain blocking. Final synthesis also receives citation correction before any notes can be saved.

Source batches target 120,000 serialized characters. Complete request inputs stay within 200,000 characters. Up to three independent reviews run concurrently. The default request limit scales with the comparison. It allows four requests per initial source batch plus 40 for final checks, with a minimum of 100 and maximum of 500. Larger comparisons can incur higher provider charges. Set `WARPLYN_RELEASE_REVIEW_MAX_REQUESTS` to a positive integer for a fixed per-invocation cap. At the limit, rerun the same command to resume. Reused checkpoints cost no requests.

Stable and preview releases run `npm run audit:shipped` before reviewing notes, including manual releases. It checks production dependencies and separately checks the Electron runtime declared as a development dependency. High or critical findings and incomplete audits block the release. Check registry access if the audit fails, or update affected dependencies and rerun the audit before retrying. Platform workflows repeat the audit against the tagged lockfile. The audit checks current exposure independently of how release notes describe past fixes.

Validated review responses, citation-correction and subdivision decisions are checkpointed under Git metadata in `release-notes-cascade/`, outside commits and release notes. Source reviews ignore changes to the tip commit hash alone. They still require matching baseline, evidence, citation IDs, model, instructions and schema. Wording and verification remain tied to the exact comparison. Checkpoints contain completed generated findings, verification results and recovery markers, excluding the API key, raw input patches and partial or invalid findings. Budget retries reuse recovery markers and completed children without resending rejected requests. Invalid checkpoints are regenerated. Network or model failures retain completed work for retry. No live provider call is part of the deterministic test gate.

Before drafting, the reviewer checks tentative security findings against source. Existing safeguards and speculative hardening do not require security wording. Confirmed fixes still require source verification. The writer sees bounded before-and-after product records. Verification pairs code with relevant commit IDs and rename diffs so a file move alone cannot establish new behavior.

For known dependency fixes, [dependency advisories](../../../../scripts/release/notes/evidence/dependency-advisories.json) link a published advisory to the fixing commit and the exact manifest change. Matching records supply bounded excerpts from eligible source files in the previous release to show how the app used the dependency. This is local evidence, not an advisory lookup service. A version change alone does not establish exposure.

After one wording correction, an ordinary suggestion with insufficient support can be omitted if other verified entries remain. The script reports the omission and validates the resulting draft again. Contradictions, unsupported bug fixes and security claims, invalid citations, and losing every proposed entry still stop preparation.

Interactive review updates one line with elapsed time, stage, requests used against the current limit, reused checkpoints and batch splits. Redirected output records stage changes and reports elapsed time after two minutes of silence. Warnings and final results stay in the log.

### Review the record

1. Review the generated wording in `release-notes/<version>.json` and confirm the baseline and pinned source. Use the printed evidence file and `git show <commit>` for claims needing closer inspection. Cascade review handles the complete eligible comparison automatically. Group net Author-visible changes, excluding reversions and internal work. Each plain single-line entry needs full reachable in-range commit IDs. Exclude markup and links. Keep rendered bullets within 8,000 characters. Set `bugFix` for evidenced fixes. For no visible changes require explicit `maintenanceOnly: true` and empty entries.
2. Require a shipped vulnerability fix for `security: true`, including dependency fixes. Require `securityReason`, supporting `securityCommits` tied to visible entries and no maintenance-only flag. Otherwise clear both evidence fields. Check stable notes begin with `## Security release` and a blank line for security fixes. Only preview security tags and versions gain `.security`. Keep record names and versions unsuffixed.
3. Type `edit`, correct the draft and type `yes` to reload. Review again. At approval, `yes` proceeds and other responses except `edit` cancel. For noninteractive retries explicitly review and set `reviewed: true`. Only the current record may be uncommitted.
4. Recheck after source changes. Committed product changes require regeneration and fresh approval. Commit or stash unrelated edits. Same-version retries can reuse reviewed notes for build-only changes in `scripts/`, `.github/`, `packages/electron/forge.config.js` and version metadata. Always rerun verification.

### Publication and retries

Confirm both package versions and lockfile, reviewed record, tag and commit on `main`. Windows coordinates both jobs. Both must use the exact tagged body and matching channel and commit, including concurrent draft creation. Publish only after both succeed and all six assets are nonempty.

On failure keep the unpublished draft and retry the same tag. Stop on mismatched metadata or existing publication. If the tag preceded its commit reaching `main`, verify containment then dispatch `gh workflow run electron-windows.yml --ref main -f tag=v1.2.3` with the actual tag.

For each stable Windows release, CI generates and validates WinGet manifests from the built installer and saves a `winget-v<version>` workflow artifact. Complete the disposable installation, upgrade, and uninstall checks before submitting it using the [WinGet submission procedure](../../../../distribution/winget/README.md). Preview releases do not generate WinGet manifests.

## Preview update drill

1. Use an older installed preview and a public prerelease with setup executable, `RELEASES` and full `.nupkg`. Compare About with GitHub for visible, maintenance-only and missing details. Check literal HTML-like text, summaries over 1,000 characters, wrapping, keyboard and screen-reader access and usable actions.
2. Create Article, Draft, Revision and Settings changes. Allow network checks, explicitly download and choose **Restart and update**. Verify current version, retained data and credentials. Repeat on AppImage separately from Debian manual upgrades.
3. Exercise discovery, download, checkpoint, snapshot, replacement and startup failures. Checkpoint or snapshot failure must leave the old app open. For failed startup [recover](https://warplyn.com/docs/update-recovery.html) with the prior installer or retained AppImage `.previous` and matching pre-update snapshot. Record both versions and recovery outcome.
