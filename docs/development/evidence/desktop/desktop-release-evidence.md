# Desktop release evidence

These dated reports describe prior builds. Use the [release runbook](../../guides/desktop/desktop-release-and-recovery-runbook.md) for current acceptance.

## 1.0 acceptance

On November 19, 2026, the maintainer confirmed installed acceptance for Windows 11 x64, the Ubuntu Debian baseline, and the named Linux AppImage environments. Windows sign-off covers the clean-profile workflow, offline editing and interrupted AI operations, recovery and migration, the second-version update drill, and keyboard and screen-reader use. The Windows sign-off is maintainer-reported and does not include exact artifact versions or individual results. The [Linux record](linux-installed-acceptance.md) distinguishes the Debian evidence from the AppImage sign-off.

[Issue #101](https://github.com/punk-link/warplyn/issues/101) records the acceptance decision. Windows 1.0 artifacts ship unsigned and desktop telemetry defaults to off. Existing explicit telemetry choices are preserved. [Windows signing](https://github.com/punk-link/warplyn/issues/41) is deferred with no target date.

## Article files

On 2026-10-02, the maintainer reported all manual checks from the Article Markdown files plan passed. This records maintainer acceptance; repeat the checks for future releases when file operations change.

The added HTML, DOCX and RTF formats require fresh packaged Windows/Ubuntu dialog and Word/LibreOffice acceptance. Automated converter, browser and production-bridge checks do not replace that manual pass.

## Native spelling

Implementation checks passed on Windows 11 x64 with Electron 43.4.1 in October 2026 for native dictionary preparation, offline cache reuse, personal-word restart persistence, renderer language/exclusion behavior, correction callback/Draft/Revision integration, and packaged Spelling Settings, including its narrow layout. Hidden-window screenshot capture after viewport emulation stalls, so the narrow layout uses accessible-control and overflow assertions. Visible detection, keyboard menus, screen readers, synthetic traffic inspection, and Linux packaged acceptance remain release checks.
