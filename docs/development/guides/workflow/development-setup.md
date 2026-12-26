# Development setup

Use the Node version in [`.nvmrc`](../../../../.nvmrc) for development and releases. Electron bundles its own runtime.

1. Run `nvm install` and `nvm use`. On nvm-windows pass the pinned version to both commands.
2. Run `npm ci` at the repository root.
3. Start desktop with `npm run dev:electron` or web with `npm run dev`.

The `extract-zip` dependency override keeps Electron packaging compatible with Node 26; its older `yauzl` dependency can silently stop extracting archives. Remove the override when Forge's packaging dependencies support Node 26 directly.

Follow the [testing guide](../testing/verification.md) for verification and the [release guide](../desktop/desktop-release-and-recovery-runbook.md) for release preparation, publication, and recovery.
