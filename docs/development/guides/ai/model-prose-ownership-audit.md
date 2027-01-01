# Production model prose ownership

This follow-up to issue #218 audits production server prompt paths under ADR-015: Assistant routing, tool descriptions and chat; Editorial and translation; selection context and Editor Notes; application Skill orchestration; intent verification; supporting generations; Fact Check extraction, research, evidence and matching; provider adapters and output schemas.

Independent system policies remain registered Markdown assets. Headings, labels, fallbacks, templates and tool/schema descriptions use versioned domain YAML validated with strict schemas. TypeScript retains conditional composition, role assignment, schema structure, bounded data and authorization. Assistant orchestration passes structured Skill execution, target-language and edit-mode data to infrastructure for rendering. Skill Markdown remains canonical.

The 79 IDs occupy 14 YAML files (67 entries) and 12 standalone Markdown policies, replacing 38 Markdown files. The custom Markdown section parser is removed. The [instruction lifecycle](instruction-asset-lifecycle.md) documents the standard format, immutable hash identities, snapshots and ESLint guard. Effective request fixtures and hashes remain unchanged, including separate Author guidance and Talking Points, with no added calls or token-bearing content.

Pure extractions preserve rendered wording and order. Effective SDK request fixtures include system roles, tools and schema descriptions. The following cleanup intentionally changes prompt formatting:

- Removed obsolete Author-guidance slots, their duplicate headings and the sentence saying guidance was supplied separately. The single current Author-guidance message remains separate from source, including Talking Points composer source and selection guidance.
- Removed unused Talking Points and narrative Author-guidance assets and registry entries.
- Neighboring context is serialized as `readOnlyNeighboringContext`; selected source remains independent. The existing local selection policy supplies the read-only and scope constraints.
- Editor Notes are serialized as `authorEditorNotes` containing passage/guidance pairs. Their existing policy moves to local Assistant and Editorial system instructions rather than travelling inside Author data.
- Correction selection serializes only the selected advisory Findings, with claim, rationale and source URLs. The local Editorial policy restricts correction to that explicit selection and preserves unrelated writing. Selection validation remains server-side.

## Deliberate code and data exceptions

Capability classification summaries, handoff reasons and exclusions remain application product-catalog records, not executable instructions. They describe supported product outcomes and are returned as ordinary discovery data. Capability IDs, activity categories, transport names, schema property names, enum values, formatting punctuation and generated rule IDs remain code/data. Schema prose descriptions are Markdown; schema structure and validation remain TypeScript.

Author requests, Article content, Skill package instructions and references, research evidence, style traits/rules, language names and provider result content remain supplied data. They are not copied into static assets. Errors, diagnostics, database migrations, transport response headers, UI copy, tests and synthetic evaluation scripts are outside production model-prose scope. Native provider tool descriptions are owned by the provider SDK, not Warplyn prose.

The two generic system rules remain generic. Skill loading is an Assistant-routing exception; application-resolved Editorial guidance and selection constraints remain local. No model-call counts, authorization, private access, persistence or approval contracts change. Offline fixtures establish composition and fidelity, not model resistance to every embedded instruction. No live provider evaluation is part of this audit.
