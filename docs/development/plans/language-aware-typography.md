# Language-aware typography release follow-up

Status: engineering implemented; manual release checks remain.

Architecture and extension procedures now live in [ADR-006](../architecture/adr-006-sqlite-lifecycle-and-recovery.md), [ADR-007](../architecture/adr-007-completion-gated-editorial-engine.md), and the [typography preset guide](../guides/writing/typography-presets.md). Author instructions live in [Style Profile](../../../site/user-docs/style-profile.md#typography-rules).

## Remaining work

1. Obtain native-language review of each candidate before activating it. The candidates are [US English v1](../../../packages/shared/src/style/presets/en-us-v1.ts), [Russian v1](../../../packages/shared/src/style/presets/ru-ru-v1.ts), and [French for France v1](../../../packages/shared/src/style/presets/fr-fr-v1.ts). Check sources, region, quotation nesting, punctuation spacing, unchanged counterexamples, and declared omissions. Record the human reviewer and date alongside approved status. Until then, keep activation disabled and previews labeled as awaiting review. Custom rules remain available.
2. Complete manual screen-reader review of language selection, custom-language entry, inherited-rule controls, and review coverage notices. Automated keyboard and persistence journeys supplement this check.
3. After any preset approval or definition change, rerun its catalog-driven shared and server fixtures and applicable release gates. Preserve any version already used in saved preferences. Delete this follow-up plan once release acceptance is complete.

Regional language choices are deferred for post-beta consideration in [GitHub issue #89](https://github.com/punk-link/warplyn/issues/89).
