---
name: refactoring
description: Apply Warplyn structure, naming and export rules when planning, writing or reviewing code.
---

# Refactoring

Stay within the request. Plans and reviews alone authorize no edits. Follow AGENTS.md for architecture, product impact and verification.

## Responsibilities

- Give each function or method one responsibility. Orchestrators sequence named operations. Extract separate work into focused functions or private methods.
- Target cognitive complexity below 10, including callbacks. Review 10–15 and simplify where clarity improves. Scores ≥16 fail. Avoid arbitrary splits to lower scores.
- Follow [parameter and property counting rules](../../../docs/development/guides/testing.md#commands). Group properties by domain concept even below the limit. Each group must meet the limit. Avoid generic bags, nesting or inheritance to hide excess properties.
- Keep exported object contracts and returned records to about ten top-level members. Group related values under explicit domain names when a shape grows beyond that.
- For `packages/server`, preserve the layer and feature ownership in [ADR-001](../../../docs/development/architecture/adr-001-three-layer-server-and-electron.md) and [ADR-014](../../../docs/development/architecture/adr-014-server-ai-boundaries.md). Run `npm run server:architecture:check` after changing server imports or ownership.

## Files and exports

- For production files, aim for fewer than 300 lines and stay below 350 including comments and blanks. A focused test suite may exceed 350 lines when its setup and scenarios cover one cohesive behavior; split at real behavior boundaries rather than mechanically.
- Name files for their responsibility. Match classes and interfaces to kebab-case files by domain and actual role, e.g. `ArticleRepository` in `article-repository.ts`. Keep required framework and tool names.
- Allow one major export per source file (class, interface, type or component). Separate independently meaningful declarations. Keep private helpers with their sole caller. Cohesive standalone functions may share a file.
- In `packages/shared`, related contracts and synchronous primitives may stay together. Preserve feature organization and public exports. Re-export-only entry points may preserve APIs elsewhere too.

## Verify

Identify the violation, behavior to preserve, callers and focused tests. Make the smallest compliant change and update affected imports and callers. Test through existing callers.

Review changed functions, filenames, line counts and exports. Run `npm run complexity:check`. If unavailable, inspect nesting and control flow manually and disclose the missing measurement. Cyclomatic complexity cannot verify this limit. Report unresolved violations.
