# Internationalization

English (`en`) defines the renderer inventory in `packages/web/src/i18n/messages.ts`. Native dialogs use the matching shared catalog. Installed translations are drafts pending human approval. See [locale terminology](../i18n/locale-terminology.md) for languages, reviewers and the issue #114 installation exception.

Show native language names. Saving Settings immediately updates renderer copy and HTML language. Persist interface locale independently of Article language. Fall back to English for unknown values.

For the public site, update [landing catalogs](../../../site/localization/landing-locales), [Plans catalogs](../../../site/localization/plans-locales) and [localized help](../../../site/user-docs) as applicable. Localize metadata and accessible labels. Verify language links including English, canonical URLs, alternates and sitemap entries.

## Application terminology

Use the [glossary](../../../site/user-docs/glossary.md) across renderer copy, native dialogs, accessible names and help. For new or changed concepts, update English first and every translated glossary in the same change. Preserve distinctions, behavior and limitations.

Translate complete ICU messages with named arguments such as `{articleTitle}` and `{count}`. Preserve arguments and rich-text tags. Never concatenate fragments or parse Author input as ICU. Use `intl.formatNumber` or `FormattedNumber` for numbers and `formatDateTime` for General timestamp preferences.

Keep separate stable IDs for accessible-only names and distinct contexts even when English matches, e.g. `articleHeader.saveRevision` and `keyBindings.saveRevision`. Review repeated actions by concept across the whole locale. Allow native inflection, capitalization and word order. Avoid global word bans and substring matching.

Preserve Article text, proposals, findings, citations, user names, model IDs, environment variables, paths, URLs, Markdown and persisted enums. Translate Skill labels and help. Keep Skill bodies and system instructions in English, including `assistant.factCheckCorrectionPrompt` and `views.updateSuggestionPrompt`.

## Command labels

Look up ID and locale in [UI terminology](../i18n/ui-terminology.md). Match controls in menus, buttons, tooltips and instructions. Rename in catalogs and affected documentation together.

- Prefer single-line captions at supported widths. Move redundant context into surrounding help. Review each workspace tab set for parallel wording.
- Use `…` for actions requiring further input, including `Save to file…` and `Load from file…` on desktop and web. Omit it for immediate and confirmation-only actions such as Archive and Delete.
- For every Author-facing UI change, even without catalog edits, run `npm run docs:i18n-terminology`. Include generated changes and run `npm run docs:i18n-terminology -- --check` before handoff. Never edit the generated table manually.

## Enforcement

- Lint and core require identical relative files and per-file keys across locales. Move namespaces together. Keep update and backup settings in `settings-updates.ts` and `settings-backups.ts` for file-size limits.
- Use application-level `I18nProvider`. Local or fixed providers belong in tests. ESLint rejects production `IntlProvider`, uncatalogued JSX and visible attributes, and localized accessible-label selectors. Use the narrow product identity allowlist. Other exceptions require a reasoned local suppression subject to repository approval rules.
- Use typed IDs and explicit `Record<DomainValue, MessageId>` mappings. Catalog tests check exact IDs and ICU syntax. Pseudo-locale tests expose hard-coded English and provider shadowing.
- Keep translations out of identifiers, selectors, control flow, enums, transport and persisted controls. Use DOM refs or stable data attributes. Only persist localized defaults as editable Article content or metadata at creation. Never retranslate stored content.
- Send stable `ApplicationErrorCode` payloads from the service. Map in renderer `i18n/errors.ts`. Exclude credentials, Article bodies, provider output, paths and stack traces from parameters.

## Adding a locale

1. Open an issue naming the language and human reviewer. Record interface glossary terms, forms, capitalization, contextual variants and confusing synonyms to avoid. Obtain native review before translation and maintain the record. English uses the glossary.
2. Copy the canonical inventory, translate all entries and add metadata. Run type, lint, catalog, pseudo-locale and component checks.
3. Obtain native review of all terminology, including dialogs and accessible names, before extending the installed registry and shared locale union. Check responsive clipping, keyboard access, plurals, dates, numbers and English fallback.
