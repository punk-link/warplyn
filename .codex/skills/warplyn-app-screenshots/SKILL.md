---
name: warplyn-app-screenshots
description: Capture or refresh real Warplyn app screenshots for the landing page and user guides, especially localized screenshot sets.
---

# Warplyn app screenshots

Use the running Warplyn app and realistic fictional content. The landing set has three views: workspace with a prepared Assistant response, Revision History, and Editor notes.

## Prepare the app once

1. Check the existing images and use `site/localize-landing-page.mjs` as the source for the current locales and screenshot mapping. Do not search for a capture script: the repo has no dedicated app screenshot generator.
2. Start a disposable development profile by setting `WARPLYN_DATA_DIR` to a new temporary directory before `npm run dev:electron`. This keeps sample Articles and connection settings away from the Author's normal workspace. Remove only the temporary profile you created, after capture.
3. If the Assistant needs a live model, add an **Environment variable** connection in **Settings → AI assistant**. The development environment may provide `OPENAI_COMMIT_GENERATION_KEY`; enter that variable's name, never its value. Ensure the Electron service inherits it, then select an active model. The variable does not configure a connection by itself. Keep the key out of commands, logs, screenshots, and committed files.

## Keep every language equivalent

Use one fictional scenario in every locale: *The River at Dusk*, with Ana, a ferryman, and a lantern. Localize the Article title and prose, Assistant request, Editor note, generated revision description, and app interface. Keep the meaning and constraints equal across languages. For example, every request should preserve Ana's point of view and quiet mood, stay under 150 words, retain the ferryman and lantern imagery, leave unresolved whether he saw her, and add no events or facts. Do not omit a constraint in any translation.

For the workspace view, capture the generated Assistant response with the setup warning absent. When the Revision History view needs a new entry, review and apply one selected edit through the app; the Author's decision must create the Revision. Capture Editor notes with the passage-specific instruction visible. Use only fictional content and keep personal data and credentials out of frame.

## Capture and check

Capture the app at the existing output resolution; do not enlarge a low-resolution image afterward. Keep the workspace at 2503×1517. Keep the Revision History crop at 422×555 so the saved entries remain visible without the blank panel tail. Preserve a consistent composition across locales, adjusting only enough to fit translated text.

English files:

- Workspace: `site/public/docs/images/editorial-assistant-example.png`
- Revisions: `site/public/revision-history-detail.png`
- Editor notes: `site/public/editor-note-detail.png`

For each non-English locale, use `site/public/landing-screenshots/<locale>/workspace.png`, `revision-history.png`, and `editor-notes.png`. Get the locale list and path mapping from `site/localize-landing-page.mjs`; do not infer the set from existing folders alone.

Before finishing, confirm all three images exist for every supported locale, compare their dimensions and framing, and visually inspect English, Russian, and a CJK locale for translation, clipping, and blank space. Run `node --test scripts/landing-languages.test.mjs` to verify the landing image routes still map to the correct locale assets. If source mappings changed, rebuild with `npm run build:site` and use the relevant browser gate.
