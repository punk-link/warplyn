# Editorial Assistant Panel

Use these decisions for the desktop Editorial Assistant Panel and its collapsed form.

## Panel foundation

- Use `bg-assistant-surface` in expanded and collapsed states and the composer: match the Article surface in both appearances. Keep the Article header, formatting toolbar, and status footer on that same surface.
- Keep form controls and menus on `bg-surface-raised` so they remain legible as raised interactive elements.
- Align the Assistant header to the Article Library header: use `min-h-18`, a `text-base font-semibold` identity title, inline SVG iconography, and a 36px collapse control.
- Do not make the Assistant title larger or use a different font treatment than the Article Library identity.
- Keep the Assistant header and Article formatting toolbar free of bottom separators. The inline Assistant resize handle is transparent at rest and shows its line on hover or keyboard focus.
- Keep the idle conversation area quiet. Place its author-centered explanation at the top and preserve open space for future editorial activity; do not fill it with permanently visible operation controls.

## Skills and composer

- Align inline Skill and Article selection chip labels to the surrounding text baseline in messages and the composer.
- Place timestamps beside message actions in a wrapping footer row. Author metadata remains available on hover and keyboard focus; responses include timestamps even when completed without a Skill.
- Place action buttons after the metadata. Add 24px above Author requests and 8px above Assistant responses, in addition to the timeline gap, to group each request with its response while separating the next exchange.
- Keep response footer buttons 24px tall for fine pointers, matching checkpoint controls, with at least 36px targets for coarse pointers.
- Start every response footer with its date, followed by status, Skill metadata and action buttons.
- Place the composer in a fixed footer.
- Keep one input border around the composer, without an additional footer separator. The expanded inline panel has no vertical divider from the Article; preserve the resize target. Article and conversation scrollbars appear immediately during scrolling, then fade out over 220 ms after 800 ms of inactivity. Reduced motion disables the fade. Preserve a stable gutter and native forced-colors visibility.
- Reserve textarea space for an inline paper-plane Send icon at the lower right. Give the icon-only Send control an accessible name and never let it cover entered text.
- Offer optional built-in skills through one **Quick actions** dropdown button immediately above the composer. Open it upward without reflowing the composer.
- Quick actions and `/` insert one structured skill tag at the composer caret. The visible tag can be removed without deleting the author’s remaining message.
- Send submits a non-empty author message, with or without a skill tag, and is disabled while streaming. Ctrl-activation of a skill sends its prepared request immediately, including existing composer guidance, as described in the [Ctrl action shortcuts](../design-system.md#ctrl-action-shortcuts). Preserve the same prerequisites and validation for both triggers.
- A non-empty Article Editor selection becomes the active request scope. Show a removable `Article selection` chip and only offer selection-compatible skills.
- The chip opens a full-passage dialog by keyboard or pointer. Dismissal restores focus without clearing scope. Focus and caret movement preserve the chip. Clearing it, editing content or switching Articles removes the passage without interrupting guidance. With no chip, the next request uses implicit Whole Article scope.
- Accompanying Editor notes use the shared animated disclosure with a rotating chevron and note count. Keep entries inset along a quiet left rule, with a truncated passage preview above each note. Preserve whitespace, wrap long text, and disable motion under reduced motion.

## Shared state and safety

- Use the default translation languages from General Settings. Translation requests may target every configured language other than the current Article language; completed targets are selected in the Translations View.
- Keep generated output and request status in the conversation area distinct from the Article.
- Once an edit has actually been applied, show one concise Revision confirmation with the usual metadata. Hide duplicate chat prose and original/replacement previews. Pending suggestions retain their preview and Apply control, regardless of the current direct-edit toggle.
- Preserve explicit approval for proposals and retain clear streaming, error, and cancellation controls.
