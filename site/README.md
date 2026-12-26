# Public site

`index.html` and `plans.html` are the page entry points. Keep published page paths, localized routes,
and assets under `public/` stable; directory cleanup must not change reader-facing URLs.

| Directory | Responsibility |
| --- | --- |
| `analytics` | Shared analytics initialization, privacy preferences and providers |
| `build` | Vite build support for legacy guide redirects |
| `landing` | Landing sections, visual examples and workspace screenshot behavior |
| `localization` | Language menus, page transforms, Vite localization and both locale catalogs |
| `plans` | Plans page presentation |
| `styles` | Styles shared by public pages |
| `public` | Assets served at fixed URLs, including localized screenshots |
| `user-docs` | VitePress content, localized guides and its theme |

Keep page-specific behavior and supporting styles with their page. Shared styles belong in `styles`
when multiple pages use them. Locale catalogs remain complete across all supported languages.
Generated `tokens.css`, `warplyn.svg`, `dist` and copied documentation are build outputs.

Run `npm run build:site`, then `npm run check:site`. Script tests and explicit browser checks live
in `scripts/site/`; see the [public-site guide](../docs/development/ui/public-site-design.md) for
design ownership, localization and verification requirements.
