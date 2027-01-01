# Instruction asset lifecycle

Authors benefit from consistent guidance across writing operations without extra model calls or extra context. The 79 IDs occupy 14 domain YAML files containing 67 fragments and 12 standalone Markdown policies, replacing 38 Markdown files. Skills remain canonical Markdown. Only requested text values reach the model; document version, group/key names and sibling values do not.

## Registration and YAML

The registry under `packages/server/src/application/assistant/instructions/registry` assigns each ID its file, typed YAML entry address (`group`, `key`), typed variables, composition version and applicable tools. YAML addresses are explicit fields, not parsed dotted paths. Each domain file uses standard YAML:

```yaml
version: 1
labels:
  article-content: Article content
templates:
  request: |-
    Exact model-facing text with {{declaredVariable}}.
```

Groups are `labels`, `fallbacks`, `templates` or `descriptions`, with meaningful named keys. Standard YAML scalar styles and chomping indicators determine the exact string: `|-` omits a final newline, `|` retains one and `|+` retains trailing blank lines. Strings may contain Markdown headings without special restrictions. Parsed YAML strings are not trimmed or otherwise rewritten. Input BOMs and CRLF normalize as before; standalone Markdown retains its previous single-final-newline normalization.

The `yaml` parser rejects malformed syntax and duplicate mapping keys. Strict Zod schemas generated from each file's registry definitions require version 1, exactly the registered groups and keys, and nonblank string text. Unknown/missing keys, invalid versions, non-string structures, anchors, aliases, tags and multiple documents fail safely. Unknown `.md`, `.yaml` and `.yml` assets are diagnosed. Duplicate IDs, entry addresses, hash identities and invalid composition/tool references also fail validation. Placeholder names must exactly match registered variables; runtime insertion remains one pass and supplied values remain data.

`hashIdentity` is an immutable identity token initialized to the asset's historical filename to preserve existing schema-v1 hashes. It is never resolved on disk and must not change when a file moves or gains siblings. Hashes still cover ID, static content, composition version, variables and tools. Compositions cover ordered section hashes, conditions and separators. Do not rename an identity during a move; change content or composition version for an intentional instruction change. The baseline fixture records all 79 rendered sections and their hashes plus composition hashes from `04ea5a56`.

## Startup and reload

The first default `AssistantInstructionSource` construction eagerly reads each registered physical asset once, parses YAML through the standard parser and strict schema, validates templates and indexes content and hashes. Registry/composition validation also completes before construction returns. Rendering and hash lookup use maps; validation returns cached diagnostics. Later default instances reuse the same process-local snapshot for the resolved root. No file watching or request-time disk reads occur.

The root is `WARPLYN_ASSISTANT_INSTRUCTIONS_DIR` when configured, otherwise the module-relative instruction directory. Cache entries are isolated by resolved root. Electron configures its resource root before creating the source. The server build and Electron extra-resource copy preserve the complete mixed Markdown/YAML tree; discovery validates both formats and packaging checks compare every registered hash.

Schema modules must remain importable before Electron configures that root. Style review and Translation create their described schemas at operation time using the engine's instruction source, including an injected alternate root. Never render an instruction in a module-level schema initializer: it can fail before the desktop startup error boundary and prevent unrelated writing from opening.

Restart the server or desktop app after editing assets. A default instance continues using its startup snapshot, including cached failures, until restart. Developer tools and tests can explicitly pass a root to construct a fresh isolated snapshot; creating an explicit-root source is the supported reload mechanism. Explicit-root sources deliberately do not share snapshots, so tests and validation of changed alternate roots cannot see stale state. There is no production hot reload API.

Missing or malformed guidance is retained as a safe per-asset error rather than throwing during startup. A placeholder mismatch disables that entry; invalid YAML syntax or schema disables that file's entries. Other valid files and unrelated writing remain available. Existing model boundaries map the safe error to the affected operation's failure before calling a provider. Validation commands report IDs and safe codes; Author errors do not expose paths or instruction contents.

An unavailable inactive conditional section does not prevent rendering a valid active section. Composition hashing uses a stable unavailable/error-code marker for an invalid member; normal composition hashes remain unchanged. Validation still reports the invalid asset, and attempting to render it fails. This marker prevents version bookkeeping from introducing a dependency on unused guidance.

## Verification and static enforcement

Run `npm run instructions:check` for source, built-server and packaged resource parity, then `npm run instructions:test` for exact production request fixtures, all section/hash baselines, sibling independence, failure isolation and single-read behavior. Production fixtures cover roles, order, tool descriptions, schemas and call arrays; exact equality protects call counts and token-bearing text. These are offline tests, not provider token-meter or quality measurements.

The production server ESLint configuration enables `project-style/no-hardcoded-model-prose`. It checks system/prompt/message fields, tool descriptions, schema `.describe()` calls, instruction variables and named prompt/message/instruction/guidance builders. Local aliases, assignments, helper return values, concatenation, templates, arrays, common array mutations and object lookups are followed. Registered asset references, supplied runtime data, identifiers, structural separators, diagnostics and serialized classification/source data remain allowed. Placeholder strings, headings and fallback prose in Author guidance are regression cases.

The guard also checks direct and statically named computed assignments to model fields, including compound and logical assignments, and schema `.meta({ description })` metadata. In prose contexts it recognizes the existing exact one-word fallbacks `None` and `Unspecified`; this is a narrow fallback list rather than a ban on single-word identifiers. Enum/literal classifications, serialized data and diagnostics retain their exceptions. Other property names and dynamically computed assignment targets require review.

This rule is a local AST heuristic, not a proof of prose ownership or a semantic security boundary. It detects multiword prose, the known one-word fallbacks above, common one-word punctuation, placeholders and parenthesized fallbacks. It cannot infer the meaning of every other single-word literal, imported helper, arbitrary class method, computed runtime value or novel encoding. Asset rendering and JSON serialization are trusted boundaries; static prose placed in ordinary serialized data fields requires review. Instruction properties and descriptions with a recognized tool/schema context inside such data are still checked. Classification records outside model sinks remain data. New production model callers outside the server require extending the ESLint scope as well as the model-call inventory. Keep the ownership audit and effective request fixtures alongside this guard; do not add suppression comments to hide failures.
