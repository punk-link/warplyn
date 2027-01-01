# Project ESLint rules

`project-style.mjs` registers rules under their stable `project-style/*` names. Each rule owns its
implementation in a separate module; keep its private helpers there. Genuinely shared AST or lexical
helpers have purpose-specific modules, such as `literal-string.mjs` and `sql-literal-masker.mjs`.

RuleTester coverage lives under `scripts/checks/style`; source/data-shape checker regressions live
under `scripts/checks/source`. The root ESLint configuration enables the rules and defines their scope.
Preserve diagnostics, autofix output, rule names and limits when reorganizing implementations.

`no-hardcoded-model-prose` is enabled for production server TypeScript. It traces local expressions
into model messages, prompt builders, tools and schema descriptions. Its flow traversal lives in
`model-prose-flow.mjs`; tests include the real root configuration and the Editorial Author-guidance
regression. See the [instruction lifecycle](../docs/development/guides/ai/instruction-asset-lifecycle.md)
for allowed data, trust boundaries and heuristic limits. The rule has no autofix or suppression options.
Static fragments belong in strict versioned YAML entries; substantial independent policies remain Markdown.

`no-inline-policy-limits` guards audited production model/validation boundaries against inline numeric
policy bounds. See the [policy limit audit](../docs/development/guides/testing/policy-limit-audit.md)
for scope, ownership decisions, structural exceptions and remaining AST limits.

Size and complexity gates discover Git-tracked and nonignored untracked JavaScript/TypeScript across
the repository, including these modules. Test-registration callbacks are exempt; their helpers are not.
