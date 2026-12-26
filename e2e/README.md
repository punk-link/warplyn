# End-to-end journeys

`browser/` and `desktop/` contain journeys grouped by feature. Browser and Electron configurations
select these directories explicitly, so a new runtime does not depend on a filename exclusion.
Keep scenario assertions and helpers with a single caller in their feature directory, and reusable fixtures in `test-support/browser`
or `test-support/desktop`. Desktop test certificates belong to its `certificates` fixture directory.

Run `npm run verify:browser` for browser journeys. Package Electron, then run `npm run verify:desktop`
for desktop journeys. Run these gates sequentially because they share ports and renderer output.
Use `npx playwright test --list` or add `--config playwright.electron.config.ts` to audit discovery.
The desktop native-dictionary project stays serial because OS personal vocabulary is shared.

Initialize persisted Settings needed by each scenario explicitly. Feature regrouping changes discovery
order, and browser journeys share backend data; do not rely on another file leaving specific defaults.

For focused runs, pass a feature spec path relative to the configured runtime directory, for example
`npm run verify:browser -- articles/article-title.spec.ts`. See the
[testing guide](../docs/development/guides/testing/verification.md) for prerequisites, hidden desktop behavior and evidence.
