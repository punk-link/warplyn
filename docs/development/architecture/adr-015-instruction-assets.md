# ADR-015: Reviewable model instructions

- Status: Accepted
- Date: 2026-12-13
- Scope: Warplyn server and development tooling

## Context

Model-facing guidance currently spans adapters, prompt builders and Skill packages. Reviewing a change requires reconstructing the actual message order and tool descriptions.

## Decision

Keep independent system policies in Markdown and related fragments in versioned domain YAML with their owning feature. Register stable IDs, ordered entries, typed inputs, conditions and applicable tools in code. Cover routing, chat, intent verification, editorial and supporting generations, research and any future repair. Keep Skill packages canonical Markdown. Reference their resolved version and content under [ADR-011](adr-011-assistant-skills-and-bounded-capabilities.md).

Group labels, fallbacks, prompt templates and tool/schema descriptions into YAML documents with `version: 1` and named groups. Parse with the standard `yaml` library and strict Zod schemas generated from the typed registry. Reject duplicate, unknown or missing keys, aliases/anchors, tags and multiple documents. Keep independent policies standalone. Physical grouping must preserve effective text, roles, order, tools and version hashes. The [instruction asset lifecycle](../guides/ai/instruction-asset-lifecycle.md) defines the format, stable hash identities, startup indexing and reload behavior.

Compose with the production builder. Preserve role boundaries and existing precedence, including selection policy after Skill guidance. Keep Article text, neighboring context and tool results separately labelled as data. Validate scope, permission and output independently in code. Avoid arbitrary template execution. Package assets deterministically for both runtimes and fail the affected operation safely on missing guidance.

## Migration and verification

Capture synthetic rendered fixtures before extraction. Compare roles, exact text, order, conditional sections and active tool descriptions across locales, selection scopes and Skill conflicts. Review intentional changes separately from moves. Hash canonical static assets and composition versions for [evaluation](adr-017-ai-evaluation.md). Exclude private input and Author Skill contents from reports.

- `instructions:check` validates registration, references, variables and packaged assets offline.
- `instructions:test` checks rendered fixtures and precedence offline.
- `instructions:render` shows effective instructions for a named synthetic fixture on demand. Never load the Author database or credentials.

Run the first two in ordinary CI before release. Use Git diffs for review. Map changed sections to affected scenarios.

## Consequences

The registered `modelSystemRules` composition contains two generic canonical assets: `assistant.source-authority` and `assistant.writing-fidelity`. Shared infrastructure automatically composes this block once in the system role across Assistant, Editorial, Fact Check and supporting model calls. Feature templates retain task-specific constraints; adapters do not append generic warnings. The application-owned `load_skill` exception belongs only to Assistant routing, where the tool exists; Editorial keeps its application-resolved writing guidance constraints locally. Supplied Skill guidance and source data are preserved, with no authorization or model-call-count changes.

Editorial source and current Author guidance occupy separate messages. Supporting summaries and Revision descriptions keep application instructions in system messages and source excerpts in serialized user data. Delimiters and prompt roles aid interpretation; server capability checks enforce captured scope and access. The [source boundary audit](../guides/ai/source-instruction-boundaries.md) records coverage and limits.

Reviewers can see why an Author receives different results. Asset packaging and fixture maintenance become explicit build responsibilities.

The [production prose ownership audit](../guides/ai/model-prose-ownership-audit.md) records the extraction of labels, fallbacks, tool and schema descriptions and orchestration guidance, intentional data-envelope cleanup, and the distinction between instruction prose and product-catalog data.
