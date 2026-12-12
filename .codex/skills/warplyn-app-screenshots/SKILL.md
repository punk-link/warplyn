---
name: warplyn-app-screenshots
description: Capture or refresh real Warplyn app screenshots for landing locales and user guides.
---

# App screenshots

## Prepare

1. Inspect existing images. Set `WARPLYN_DATA_DIR` to a new temporary directory before `npm run dev:electron`. After capture, close the app and remove only that profile.
2. If a live model is needed, ensure Electron inherits the approved environment variable. In **Settings** → **AI assistant**, add an **Environment variable** connection by name (e.g. `OPENAI_COMMIT_GENERATION_KEY`) and select an active model. Never expose values in commands, logs, captures or files.
3. Use fictional content only. Match original resolution without upscaling. Keep personal data and credentials out of frame.

## Landing set

Use `site/localize-landing-page.mjs` for supported locales and image paths. Keep framing consistent, allowing room for translations.

Localize the interface, *The River at Dusk* title and prose, Assistant request, Editor note and generated revision description. In every language preserve Ana’s viewpoint, quiet mood, ferryman and lantern imagery. Keep it under 150 words, leave whether he saw her unresolved and add no events or facts.

| View | Capture |
| --- | --- |
| Workspace | Generated Assistant response without setup warning, 2503×1517 |
| Revision History | Saved entries without blank panel tail, 422×555. If needed, review and apply one chosen edit through the app to create a Revision. |
| Editor notes | Passage-specific instruction visible |

Check all three files, dimensions and framing in every locale. Inspect English, Russian and one CJK locale visually for translation, clipping and blank space. Run `node --test scripts/landing-languages.test.mjs`. For mapping changes also run `npm run build:site` and the applicable browser gate.
