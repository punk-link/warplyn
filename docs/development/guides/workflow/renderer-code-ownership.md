# Renderer editor and Assistant ownership

Within each feature, separate hooks and contract declarations from components where roles mix.
Feature views use `components/` for their visual surfaces and `hooks/` for stateful behavior; private
presentation helpers remain with their view owner. Existing component collections retain their owner
and separate hooks/contracts without adding redundant component directories. Browser backups likewise
separate components, error types and operation results. Apply this across Settings, UI and Workspace,
not just the editor or Assistant. See [package ownership](package-feature-ownership.md).

Keep editor composition in [editor](../../../../packages/web/src/workspace/editor): the editable
surface, read-only Revision preview and editor configuration. Group notes, clipboard conversion,
Markdown conversion, selection contracts, toolbar controls and plugins under their named owners.
Context-menu integration and native menu bindings share the `context-menu` owner; low-level format
operations remain in `formatting`. Import selection contracts directly rather than through plugins.

Within [Assistant components](../../../../packages/web/src/workspace/components/assistant), `composer`
owns input, Skill picking, draft storage and sending controls; `timeline` owns conversation ordering,
activity and scroll behavior; `messages` owns individual response presentation and checkpoint review.
Private support stays with its caller. Panel-wide timing lives beside the Assistant panel.

Mirror these responsibilities under `packages/web/tests/workspace`. Keep cross-workflow workspace
journeys at the workspace test level. Moves preserve behavior, labels, DOM layout and public client
contracts. Update test imports, module mocks, product evidence paths and generated product inventories.

Workspace state follows the same rule. Assistant requests, streaming, history, selection and edits
have separate owners. Proposal review, acceptance, recovery, summaries and stream handling stay
distinct; root modules compose their stores and actions. Article state composes cache, mutations,
attention, drafts, history and file operations; publishing state belongs to its own feature.
Import request status and proposal contracts from their defining modules. AssistantRequestStatus
describes Assistant execution; EditorialRequestStatus describes Editorial execution. Neither is the
acceptance state of an immutable Proposal. Keep tests under the matching state responsibility.

Settings recovery lives under `packages/web/src/settings/recovery`: `backups` owns backup contracts,
browser directory permissions, bundle conversion, execution and automatic-backup coordination;
`skills` owns Skill recovery state. Recovery controls remain under `settings/components/recovery`.
Keep application Settings composition and section dispatch at the Settings root. Mirror focused
recovery tests under `packages/web/tests/settings/recovery`; screen-level journeys remain with the
Settings integration tests. Relocation does not change permission prompts, backup formats or timers.
