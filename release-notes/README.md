# Release records

Each versioned JSON file records reviewed release wording, security classification and supporting
Git evidence. Release tooling validates these records, checks the pinned source and baseline commits,
and renders the approved public release body. They are workflow inputs and historical evidence.

Keep this directory and versioned filenames stable: tooling also reads records from historical
Git revisions. Preserve published records and their pinned source and baseline evidence when
maintaining release history.

Follow the [release and recovery runbook](../docs/development/guides/desktop/desktop-release-and-recovery-runbook.md)
when preparing a new release. The [documentation index](../docs/README.md) links the related product
model, generated inventories, procedures and verification evidence.
