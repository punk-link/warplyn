---
name: warplyn-app-screenshots
description: Capture or refresh real Warplyn app screenshots for landing locales and user guides.
---

# App screenshots

## Prepare

1. Inspect the existing images and the pages that use them. Keep each image's intended content, framing, and dimensions unless the request calls for a specific correction.
2. Set `WARPLYN_DATA_DIR` to a new temporary directory before launching `npm run dev:electron`. Keep the Electron app alive until captures finish. If the shell inherited `ELECTRON_RUN_AS_NODE=1`, remove it from Electron's environment before launch; otherwise Electron may exit as Node instead of opening the app.
3. When AI output is needed, configure a temporary **Environment variable** connection using the approved variable name (for example, `OPENAI_COMMIT_GENERATION_KEY`). An active connection is not necessarily verified: test it, confirm its status is **Connected**, refresh available models, and select a default model. Reload the workspace and confirm the Assistant setup warning is gone. Never print, copy, or capture credential values.
4. Set **Settings → General → Theme** to **Light** explicitly; do not rely on the computer's system theme. Confirm the actual app screen is light before capturing.
5. Use fictional content only. Keep secrets, personal data, setup dialogs, error toasts, open menus, and the pointer out of screenshots. Prefer a cursor-free capture method. Do not use generated images or mockups as substitutes for app state.
6. Capture at the source's physical resolution. Do not upscale, stretch, or crop visible text, controls, or content to force a target size. If the requested dimensions cannot be reached without those changes, adjust the app capture viewport or scale first. Inspect the saved files, not only the live screen.

## Landing screenshots

Use `site/localize-landing-page.mjs` as the source of truth for supported locales and image paths. Capture English plus every supported locale. The English workspace image uses the generated landing path declared by that script; the other English images live at `site/public/revision-history-detail.png` and `site/public/editor-note-detail.png`. Other locales use `site/public/landing-screenshots/<locale>/` with `workspace.png`, `revision-history.png`, and `editor-notes.png`.

Localize the interface, *The River at Dusk* title and prose, Assistant request, Editor note, and generated revision description. Avoid mixing English example text into a translated locale except for names and product terms that are intentionally untranslated. In every language preserve Ana's viewpoint, the quiet dusk mood, ferryman and lantern imagery, and whether he saw her unresolved. Keep the story under 150 words; add no events or facts. Use an actual response from the connected model and create saved Revisions in the app when needed for the history view.

| View | Capture |
| --- | --- |
| Workspace | Localized Article and generated Assistant response, with no setup warning; 2503×1517. |
| Revision History | Localized saved entries; 422×555. Include complete rows, adapt the crop to wrapped translations, and leave neither a partial row nor a blank panel tail. |
| Editor notes | The actual note edit form with its selected passage, full Assistant guidance, and Save button visible. Crop the form cleanly; exclude the app sidebar and Assistant rail, and do not truncate the passage, instruction, or button. |

Check all three files, dimensions, text, and framing in every locale. Inspect English, Russian, and at least one CJK locale visually for translation, clipping, blank space, light theme, and cursor artifacts. Run `node --test scripts/landing-languages.test.mjs`. For mapping changes also run `npm run build:site` and the applicable browser gate.

## User guide screenshots

Refresh the real app images under `site/user-docs/public/images/` when the user guide screenshots are in scope. Check the referencing guide pages first, then capture the feature and state each page describes. Current image names include `writing-workspace.png`, `editorial-assistant-example.png`, `proposal-review.png`, `style-profile-rules.png`, `skill-creator-example.png`, `ai-providers-and-models.png`, `backups-and-recovery.png`, and `diagnostic-and-usage-data.png`.

Keep guide screenshots consistent with the surrounding instructions and their existing dimensions. Use fictional Articles, requests, labels, and data. For connection and diagnostics screens, show only safe status and example labels; never show key values, personal data, private Article content, or raw provider errors. After replacement, verify each guide's image path still resolves and visually inspect the crop and legibility at its rendered size.

## Cleanup

After capture, close the app and remove only the temporary `WARPLYN_DATA_DIR` profile created for this run. Do not change or delete the author's regular profile, existing credentials, or other app data.
