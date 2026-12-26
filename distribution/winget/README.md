# WinGet submission

The `templates` directory contains reusable manifest templates for `PunkLink.Warplyn`.
`{{VERSION}}`, `{{PUBLISHER}}` and `{{INSTALLER_SHA256}}` are filled by the generator from the
Electron package metadata and the built installer. Templates must be generated before validation or submission.

Verify that the generated publisher, package name and version match the installed app's Windows registration.
Publisher metadata does not provide a digital signature or remove Windows' unsigned-publisher warning.

Each stable Windows release automatically generates and validates fresh manifests after building the installer. Download the `winget-v<version>` artifact from the Windows release workflow. It uses the package version and publisher, the release installer URL, and the SHA-256 of the built installer. Preview releases skip this step. Change shared installer settings in `templates` when packaging changes. Generation does not submit a pull request to WinGet or replace the installed lifecycle checks below.

If WinGet is absent from the CI runner, the workflow installs it using Microsoft's [PowerShell bootstrap procedure](https://learn.microsoft.com/en-us/windows/package-manager/winget/).

To generate and validate locally, run from the repository root with the matching built installer:

```powershell
$version = (Get-Content packages/electron/package.json | ConvertFrom-Json).version
node scripts/release/generate-winget-manifests.mjs "path/to/Warplyn-$version-win32-x64-setup.exe" .tmp/winget
winget validate --manifest ".tmp/winget/$version" --disable-interactivity
```

Before submitting, validate the generated manifests and test silent installation, upgrade from the previous release, and uninstall in a disposable Windows 11 environment. Do not use an Author's working installation for these checks. The Squirrel installer uses `--silent`; generation alone does not verify its unattended behavior.

After those checks pass, copy the three generated manifests to `manifests/p/PunkLink/Warplyn/<version>/` in a fork of [winget-pkgs](https://github.com/microsoft/winget-pkgs), then open a pull request. Check for an existing Warplyn entry or submission first.

See Microsoft's [submission guide](https://learn.microsoft.com/en-us/windows/package-manager/package/repository) and [installation validation guide](https://github.com/microsoft/winget-pkgs/blob/master/doc/Validation.md).
