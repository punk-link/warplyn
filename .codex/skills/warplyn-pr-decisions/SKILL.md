---
name: warplyn-pr-decisions
description: Write, refresh or independently review the Decisions & constraints section of a Warplyn pull request against its diff and requirements.
---

# PR decision report

Surface what the owner might want to reconsider before merging. Include a report whenever the change has material consequences, even for a one-line change to a database limit. Omit the section for routine changes with no such consequences.

## Find the decisions

Inspect the full diff from the merge base with the PR target to the current head. Trace changed defaults and constraints through configuration, validation, migrations, runtime behavior and focused tests as relevant. Compare with the linked issue and discussion, explicit user decisions, applicable product model records, ADRs and established behavior. A document added in this PR alone cannot establish prior agreement.

## Write or refresh

Use `## Decisions & constraints` in the [PR description](../../../.github/pull_request_template.md). Aim for 5–10 bullets and about 150 words. Use fewer when enough. Lead with the most consequential points and use only relevant bold group labels.

- **Behavior** — business rules, defaults, edge cases and what happens on failure.
- **Limits** — effective values, units, scope and what happens at the boundary. Give old and new values when changed. Distinguish database constraints, configurable defaults, advisory thresholds and measurement caps.
- **Data & privacy** — what persists, migrates, expires, gets deleted or leaves the device, and under which permissions or consent.
- **Decisions** — choices left open by the issue and the reason for each when known.
- **Trade-offs** — concrete limitations or deferred behavior and who is affected.

Prefix a bullet in any group with ⚑ when an agent independently made a material product choice that neither requirements nor established conventions settled. When used, add a brief key explaining the flag. If authorship or rationale is unclear, state the consequence and identify any open question without guessing.

Skip acceptance criteria recaps, file lists, routine refactors, generic assurances and CI results. On material updates, regenerate from the whole PR, remove stale claims and preserve unrelated description text and issue links. If editing the PR is outside scope, return the proposed section locally.

## Review

Derive the material decisions independently before comparing them with the description. Check for a missing report, omitted consequences, inaccurate numbers, stale claims and unsupported or missing flags. Report discrepancies with evidence from the reviewed revision and suggested wording. Call out unavailable evidence that limits verification. Keep review-only work read-only.
