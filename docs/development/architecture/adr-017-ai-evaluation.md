# ADR-017: Independent AI quality evaluation

- Status: Accepted (target architecture, implementation pending)
- Date: 2026-12-13
- Scope: Warplyn server and development tooling

## Context

A poor Proposal can reflect incorrect routing, weak writing or a failed provider. Authors benefit when regressions can be assigned to the responsible subsystem.

## Decision

Extend the [existing evaluation harness](../guides/assistant-evaluation.md) with explicit suites and shared synthetic fixtures.

| Suite | Controlled boundary | Evidence |
| --- | --- | --- |
| Assistant | Substitute artifact outcomes, retain production discovery, authorization and completion | Capability, arguments, scope, clarification, steps and terminal outcome |
| Editorial | Invoke workflows directly with fixed guidance | Meaning, voice, source fidelity, Markdown, URLs, numbers and selection boundaries |
| Reliability | Script provider failures and time | Attempts, latency, cancellation, duplicate effects and recovery |
| End to end | Exercise integrated paths with isolated storage | Final artifact, persistence and Author-visible outcome |

Separate deterministic checks from human or calibrated model judgments. Record fixture and rubric versions, revision, model settings, [instruction](adr-015-instruction-assets.md) and tool versions, synthetic Skill versions, sample counts, failures, latency, usage and cost where known. Keep missing values unknown. Separate injected failures from provider observations. Compare matched configurations and retain failed repeats.

## Verification and consequences

Run deterministic contracts, instruction and architecture checks in ordinary CI. Prove deliberate wrong routing, scope expansion, duplicate writes and invalid persistence are detected. Safety failures block regardless of aggregate scores. Establish quality thresholds only after baselines. Map changes to suites and flag missing evidence. Keep paid runs explicit, budgeted and separate from ordinary CI. Use broader repeated comparisons for experiments. No private data, credentials in reports, remote reporting or new release requirement.

Maintaining independent fixtures costs effort. It allows a routing change to be evaluated without paying for editorial generation or confusing writing quality with tool selection.
