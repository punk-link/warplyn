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

Separate deterministic checks from human or calibrated model judgments. Use a versioned change-to-suite map for instruction, tool, runtime and workflow edits. Record report, suite-map, fixture and rubric versions, source revision/fingerprint, model settings, [instruction](adr-015-instruction-assets.md) and tool evidence, synthetic Skill versions, planned scenario IDs and expected outcomes, expected and observed repeat counts, failures, stage latency, attempts, usage and cost where known. Keep missing values unknown. Count intentional negative fixtures only when their status matches the scenario expectation and their nonempty objective checks pass. Separate simulated reliability, integrated outcomes and live samples. Classify provider/recovery failures separately from quality defects, retain failed repeats, and list missing suite evidence without starting paid runs.

Evaluation reports may project stage, outcome, elapsed time and bounded failure category from existing allowlisted telemetry. They exclude operation identifiers, provider payloads, private content and raw errors. Mark synthetic failures separately from provider observations and quality defects; leave origin unknown when evidence overlaps. This projection adds no application telemetry, storage or export. #104 and #174 retain ownership of operational outcomes and grounding diagnostics respectively.

## Verification and consequences

Run deterministic contracts, instruction and architecture checks in ordinary CI. Prove deliberate wrong routing, scope expansion, duplicate writes and invalid persistence are detected. Safety failures block regardless of aggregate scores. Establish quality thresholds only after baselines. Map changes to suites and flag missing evidence. Keep paid runs explicit, budgeted and separate from ordinary CI. Use broader repeated comparisons for experiments. No private data, credentials in reports, remote reporting or new release requirement.

Maintaining independent fixtures costs effort. It allows a routing change to be evaluated without paying for editorial generation or confusing writing quality with tool selection.
