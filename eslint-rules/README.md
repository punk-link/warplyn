# Project ESLint rules

`project-style.mjs` registers rules under their stable `project-style/*` names. Each rule owns its
implementation in a separate module; keep its private helpers there. Genuinely shared AST or lexical
helpers have purpose-specific modules, such as `literal-string.mjs` and `sql-literal-masker.mjs`.

RuleTester coverage lives under `scripts/checks/style`; source/data-shape checker regressions live
under `scripts/checks/source`. The root ESLint configuration enables the rules and defines their scope.
Preserve diagnostics, autofix output, rule names and limits when reorganizing implementations.

Size and complexity gates discover Git-tracked and nonignored untracked JavaScript/TypeScript across
the repository, including these modules. Test-registration callbacks are exempt; their helpers are not.
