---
name: warplyn-user-docs
description: Write or revise Warplyn help articles, setup guides and Author-facing feature instructions.
---

# User documentation

## Cover the task

Map each requested topic to an Author task. Extend the relevant article or add one where it improves discovery. A definition or link alone cannot teach a workflow. Group related tasks naturally, independent of article count.

Check current behavior against implementation or product records. Explain when the feature helps, prerequisites, steps, expected results and recovery. Place platform warnings, fallbacks and limits beside the affected step. Explain unfamiliar terms briefly. Omit internal architecture, budgets and release rationale.

## Match the application

- Use the [glossary](../../../site/user-docs/glossary.md) and one name per concept. Distinguish App model from Default model.
- Check [UI terminology](../../../docs/development/i18n/ui-terminology.md) in the target language and verify rendered controls and paths. Consult the catalog for missing or stale entries. Match labels throughout headings, steps and references. Repair links after renames.
- Write Warplyn plainly. Italicize domain terms such as *Article*, *Draft* and *Revision*. Use **File** → **Settings** for menu paths, inline code for commands and fenced blocks for multiline commands. Prefer the current releases link over version pins.

## Examples and images

Use *The River at Dusk* scenes, dialogue, characters and chapters even for technical examples. Preserve the feature’s actual audience and limits. Give the Assistant bounded requests. Mention Author decisions only where a step requires them. Put long examples in callouts.

Use legible real captures from the user if preferred or follow [app screenshots](../warplyn-app-screenshots/SKILL.md). Link each image to its full size and verify the built URL under the configured base path.

## Verify

Walk through every requested task as an Author. Check purpose, terminology, control discovery and completion.

When adding or moving pages, update the guide index, VitePress sidebar and public sitemap together. Run `npm run build:site` before checking metadata. Docs-only builds leave root output and sitemap stale.

Inspect rendered index destinations, sidebar and previous/next order. A sidebar index link alone does not put the index in sequence. Check external-link icons look distinct from punctuation. Report source checks, builds and manual walkthroughs separately.
