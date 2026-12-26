# Renderer editor and Assistant ownership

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
