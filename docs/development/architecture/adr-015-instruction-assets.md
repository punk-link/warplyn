# ADR-015: Reviewable model instructions

- Status: Accepted (target architecture, implementation pending)
- Date: 2026-12-13
- Scope: Warplyn server and development tooling

## Context

Model-facing guidance currently spans adapters, prompt builders and Skill packages. Reviewing a change requires reconstructing the actual message order and tool descriptions.

## Decision

Keep static prose in versioned Markdown with its owning feature. Register stable IDs, ordered sections, typed inputs, conditions and applicable tools in code. Cover routing, chat, intent verification, editorial and supporting generations, research and any future repair. Keep Skill packages canonical. Reference their resolved version and content under [ADR-011](adr-011-assistant-skills-and-bounded-capabilities.md).

Compose with the production builder. Preserve role boundaries and existing precedence, including selection policy after Skill guidance. Keep Article text, neighboring context and tool results separately labelled as data. Validate scope, permission and output independently in code. Avoid arbitrary template execution. Package assets deterministically for both runtimes and fail the affected operation safely on missing guidance.

## Migration and verification

Capture synthetic rendered fixtures before extraction. Compare roles, exact text, order, conditional sections and active tool descriptions across locales, selection scopes and Skill conflicts. Review intentional changes separately from moves. Hash canonical static assets and composition versions for [evaluation](adr-017-ai-evaluation.md). Exclude private input and Author Skill contents from reports.

- `instructions:check` validates registration, references, variables and packaged assets offline.
- `instructions:test` checks rendered fixtures and precedence offline.
- `instructions:render` shows effective instructions for a named synthetic fixture on demand. Never load the Author database or credentials.

Run the first two in ordinary CI before release. Use Git diffs for review. Map changed sections to affected scenarios.

## Consequences

Reviewers can see why an Author receives different results. Asset packaging and fixture maintenance become explicit build responsibilities.
