# Assistant selected-scope validation, 2026-12-30

Environment: Windows 11 Pro 10.0.26300, Node 26.13.0, Playwright 1.65.0 and Electron 43.10.1. Browser journeys use the deterministic local service; desktop journeys use isolated development and rebuilt packaged applications. No provider credentials or private Author material were used.

## Behavior and acceptance evidence

The pre-change bounded-selection browser journey and packaged Assistant recovery journey passed. Source inspection confirmed the existing compact chip, explicit clearing, composer-focus preservation, Skill scope metadata and final fingerprint validation. Changes address inspection and invalidation while retaining those safeguards.

| Behavior | Verified result |
| --- | --- |
| Passage inspection | The existing chip opens the complete selected text in a shared native dialog. Keyboard traversal reaches Inspect and Clear; long passages scroll from the keyboard. Escape and Close preserve scope and restore trigger focus. Clearing returns focus to the composer. |
| Scope changes | Edits and Article switches remove the chip. The composer retains guidance for the current Article and allows sending without a recovery step. |
| Activation and operation | Normal, Ctrl and keyboard Quick actions and menus submit the same selected offsets. Scope compatibility remains enforced. The bounded replacement journey accepts its Proposal, reloads and preserves neighboring text. |
| Author control and privacy | Whole Article scope remains implicit. Existing bounded selection-context policy, approval, Draft recovery, Revision history and background execution behavior remain intact. No provider context, permissions or persistent scope storage were added. |

When the chip disappears, the next explicit send uses implicit Whole Article scope. Authors can select another passage before sending.

Focused evidence lives in the [selection-state tests](../../../../packages/web/tests/workspace/state/assistant/selection/hooks/use-assistant-selection.test.tsx), [inspection tests](../../../../packages/web/tests/workspace/components/assistant/composer/SelectionChip.test.tsx), [browser scope journeys](../../../../e2e/browser/assistant/selection-scope.spec.ts), [bounded-result journey](../../../../e2e/browser/assistant/selection-context.spec.ts) and [packaged Assistant journey](../../../../e2e/desktop/assistant/electron-assistant.spec.ts).

## Initial verification before the nonblocking update

| Gate | Result |
| --- | --- |
| `npm run verify:core` | Passed all static, instruction, script and workspace checks; renderer suite: 505 tests in 110 files. |
| Focused renderer regressions | 28 tests passed in six files. |
| `npm run lint`, `npm run typecheck`, `npm run complexity:check` | Passed; no new or enlarged size violations. |
| `npm run verify:browser` | 75 passed; final focused selection rerun: 14 passed. |
| `npm run package:electron` | Windows x64 package built successfully. |
| `npm run verify:desktop` | 16 passed, one skipped in default hidden mode. The updated packaged Assistant inspection, invalidation and restart journey passed. |
| Product, documentation and terminology | Records and inventories regenerated; product validation, documentation checks, all 11 locale catalogs, terminology check and diff whitespace check passed. |

Agent-operated visual inspection covered 1440 × 900 light and 390 × 760 dark layouts. Full text wrapped within the dialog and dismissal restored focus. Automated journeys additionally cover 760px layouts and long-passage scrolling.

The skipped desktop test requires a visible window to exercise Russian native spelling markers; it is unrelated to selected-request scope. Linux packaging, a screen-reader session and native-speaker translation review were not performed. New visible and accessible copy is present in all 11 existing locales.
