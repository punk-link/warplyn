# Test structure follow-up - 2026-12-24

This follows the [historical reduction audit](2026-12-24-test-suite-audit.md).
Its measurements describe the earlier cleanup, not this structural pass.
Production behavior, dependencies, scenario markers and check enforcement remain unchanged.

## Ownership and scenarios

- Application Result retains generic success/error mapping. Eight Settings
  normalization guarantees moved to the normalizer owner, and Publishing's
  invalid-profile/no-write guarantee moved to PublishingService. Existing
  repository profile rejection does not prove the service avoids writes.
- Article operation conflicts now use fresh typed Article/Draft values instead
  of opening SQLite. Draft payload identity, Revision payload identity and
  unexpected fault propagation have independent failure names. ArticleService's
  failed-save/title-generation guard moved to its own suite and retains a real
  database and unchanged stored Revision assertion.
- The broad landing check became ten behavior groups for each of eleven locales:
  metadata, accessible copy, documentation links, example markup, language
  disclosure, screenshots, Plans/language links, guide/download links, script/icon
  wiring and structured metadata. Each failure names its locale. All original
  assertions remain, with read-only localized DOMs and the source DOM reused.
- Deadline policy selection/conversion now runs with an in-memory Settings port:
  default, configured and unlimited each have a name. One configured-deadline
  integration retains actual orchestration, abort propagation, failed execution
  persistence, late-output exclusion and unchanged Revision evidence. Continuous
  HTTP streaming, partial findings and finished artifacts remain real integrations.
- Browser file-client cancellation, invalid format, unreadable bytes and Unicode
  reselection now have separate names and fresh picker/client state.

## Boundaries retained after review

Codec tests own OOXML numbering, inline marks and format-specific parsing.
Browser HTML/DOCX/RTF journeys retain the faithful portable content smoke fixture:
each format must travel through UI selection, download, review/import and reload.
Packaged DOCX/RTF journeys separately prove file-URL worker loading, absent from
direct codec tests. Native Markdown covers dialogs, IPC, full-Article/Revision
export and restart recovery. Moving these assertions into codecs would lose
the boundaries they protect; no lower-level permutations were added to E2E.

Analytics runtime tests observe loader initialization, event dispatch and privacy
preferences. Source checks retain the development PROD guard and inline-counter
prohibition, neither fully subsumed by the built-site measurement-ID check.
Their existing fault-injection evidence remains in the historical audit.

## Verification and measurements

Focused: Settings/Publishing/Result 10 passed; Article operations/ArticleService
4 passed; deadline policy/integration 8 passed; landing 115 passed (4.341 seconds);
browser file client 6 passed (4.52 seconds). Core and E2E results follow below.

No case-count reduction is claimed. The purpose is clearer failure attribution
and cheaper faithful setup. Earlier baseline and partial-overlap timings remain
historical single samples; they are not performance promises for this pass.

Test/spec source size changed from 366 files, 50,705 lines and 2,471,958
normalized UTF-8/LF bytes immediately before this pass to 370 files, 50,913
lines and 2,476,994 bytes. The existing 25-line/662-byte shared SDK-error helper
is unchanged and excluded from both glob totals. Temporary logs remain outside
tracked work under the original baseline run directory, with a `structural-`
prefix. Environment and worker settings match the historical audit.

Core passed all static gates, including architecture, complexity, lint and
typecheck. Its 53 repeated instruction cases passed in 11.321 seconds and are
excluded from unique totals. Primary runner results:

| Runner | Cases before -> after | Passed | Skipped | Seconds before -> after |
| --- | --- | --- | --- | --- |
| Scripts (51 files) | 189 -> 298 | 298 | 0 | 98.451 -> 140.727 |
| Electron units (30 files) | 99 -> 99 | 99 | 0 | 7.857 -> 10.302 |
| Server (127 -> 131 files) | 578 -> 590 | 588 | 2 | 66.619 -> 86.151 |
| Shared (15 files) | 38 -> 38 | 38 | 0 | 0.506 -> 0.635 |
| Web (104 files) | 477 -> 480 | 480 | 0 | 136.020 -> 158.350 |

These are runner-reported samples, not a speed comparison: broader names and
cheap independently isolated fixtures intentionally increase case count. The
landing-only focused run is not comparable to the full script runner duration.

Browser Chromium retained 27 input files and 60 cases: all passed with zero
skips in 4.4 minutes (rounded), versus the preceding 3.4-minute sample. The
shared backend and runtime boundaries remain covered independently of codecs.

Fresh Windows packaging passed after browser verification. Packaged desktop
retained 12 input files and 17 discovered cases: 16 passed, one unchanged skip,
in 3.5 minutes (rounded), versus the preceding 2.8-minute sample. Core, browser,
packaging and desktop ran sequentially. Final product and documentation checks
and whitespace validation passed. No dependencies, commits or production changes
were introduced.

Across unique primary and E2E runners, discovered cases increased from 1,458 to
1,582; passing/executed cases increased from 1,455 to 1,579. Three skips remain:
POSIX-only permissions, opt-in native Linux credentials and the visible native
spelling marker excluded by hidden desktop mode. Native Linux packaging/runtime,
visible marker verification, broader manual accessibility and live provider
quality remain unrun. These are platform/manual limits, not replaced coverage.

After the full runs, review removed the obsolete default-setting branch from
the configured deadline test. All eight deadline tests, focused ESLint, product
validation and whitespace checks passed again. The size totals include this edit.
