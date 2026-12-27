import assert from "node:assert/strict";
import { accessSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import test from "node:test";

import { checkServerArchitecture } from "./server-architecture-boundaries.mjs";
import { serverFeaturePublicApi } from "./server-feature-public-api.mjs";


const removalIssue = "https://github.com/punk-link/warplyn/issues/191";
const noExceptions = { schemaVersion: 1, exceptions: [] };


test(
    "every declared public server entry point exists",
    () => {
        for (const source of serverFeaturePublicApi)
            accessSync(new URL(`../../../${source}`, import.meta.url));
    }
);


test(
    "Assistant uses declared Skill ports without exposing new contracts or private ports",
    async () => {
        const result = await checkFixture(
            {
                "packages/server/src/application/assistant/consumer.ts": [
                    'import "../skills/ports/skill-catalog.js";',
                    'import "../skills/ports/private-source.js";',
                    'import "../skills/contracts/unreviewed.js";',
                ].join("\n"),
                "packages/server/src/application/skills/ports/skill-catalog.ts": "export interface SkillCatalog {}",
                "packages/server/src/application/skills/ports/private-source.ts": "export interface PrivateSource {}",
                "packages/server/src/application/skills/contracts/unreviewed.ts": "export interface Unreviewed {}",
            }
        );
        assert.equal(result.errors.length, 2, result.errors.join("\n"));
        for (const target of ["ports/private-source.ts", "contracts/unreviewed.ts"])
            expectViolation(
                result,
                "server-assistant-only-public-skill-contracts",
                "packages/server/src/application/assistant/consumer.ts",
                `packages/server/src/application/skills/${target}`
            );
    }
);


test(
    "ports, contracts and feature indexes are private unless explicitly public",
    async () => {
        const result = await checkFixture(
            {
                "packages/server/src/application/editorial/consumer.ts": [
                    'import "../articles/ports/article-store.js";',
                    'import "../articles/ports/article-draft-store.js";',
                    'import "../articles/contracts/unreviewed.js";',
                    'import "../articles/index.js";',
                ].join("\n"),
                "packages/server/src/application/articles/ports/article-store.ts": "export interface ArticleStore {}",
                "packages/server/src/application/articles/ports/article-draft-store.ts": "export interface ArticleDraftStore {}",
                "packages/server/src/application/articles/contracts/unreviewed.ts": "export interface Unreviewed {}",
                "packages/server/src/application/articles/index.ts": "export const unreviewed = true;",
            }
        );
        assert.equal(result.errors.length, 3, result.errors.join("\n"));
        for (const target of ["ports/article-draft-store.ts", "contracts/unreviewed.ts", "index.ts"])
            expectViolation(
                result,
                "server-feature-imports-only-public-contracts",
                "packages/server/src/application/editorial/consumer.ts",
                `packages/server/src/application/articles/${target}`
            );
    }
);


test(
    "server dependency rules inspect all source extensions",
    async () => {
        const extensions = ["ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs"];
        const files = Object.fromEntries(
            extensions.map(
                (extension) => [`packages/server/src/application/violation.${extension}`, 'import "../infrastructure/private.ts";']
            )
        );
        files["packages/server/src/infrastructure/private.ts"] = "export {};";
        const result = await checkFixture(files);
        assert.equal(result.productionSourceCount, extensions.length + 1, result.errors.join("\n"));
        for (const extension of extensions)
            assert.ok(result.errors.some((error) => error.includes(`application/violation.${extension}`)), result.errors.join("\n"));
    }
);


test(
    "SDK access follows the migrated model adapters while arbitrary Assistant modules remain blocked",
    async () => {
        const source = 'import type { LanguageModel } from "ai"; export type Model = LanguageModel;';
        const result = await checkFixture(
            {
                "packages/server/src/infrastructure/assistant/ai-sdk-assistant-agent.ts": source,
                "packages/server/src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.ts": source,
                "packages/server/src/infrastructure/assistant/unreviewed-helper.ts": source,
                "node_modules/ai/package.json": JSON.stringify({ name: "ai", main: "index.js", types: "index.d.ts" }),
                "node_modules/ai/index.js": "export {};",
                "node_modules/ai/index.d.ts": "export interface LanguageModel {}",
            }
        );
        assert.equal(result.errors.length, 1, result.errors.join("\n"));
        expectViolation(
            result,
            "server-provider-sdk-only-infrastructure",
            "packages/server/src/infrastructure/assistant/unreviewed-helper.ts",
            "node_modules/ai/index.js"
        );
    }
);


function makeTypeScriptConfig() {
    return JSON.stringify(
        {
            compilerOptions: {
                module: "NodeNext",
                moduleResolution: "NodeNext",
                target: "ES2022",
                paths: {
                    "@server-infra/*": ["src/infrastructure/*"],
                    "@skladno/shared": ["../shared/src/index.ts"],
                },
            },
            include: ["src/**/*.ts"],
        }
    );
}


function makeReport(sources, { availableTypeScript = true, totalCruised = sources.length, violations = [] } = {}) {
    return {
        modules: sources.map((source) => ({ source })),
        summary: {
            totalCruised,
            environment: { transpilersFound: [{ name: "typescript", available: availableTypeScript }] },
            violations,
        },
    };
}


function expectViolation(result, rule, sourcePath, targetPath) {
    const message = `New ${rule} edge: ${sourcePath} -> ${targetPath}`;
    assert.ok(result.errors.includes(message), result.errors.join("\n"));
}


async function checkFixture(files, exceptions = noExceptions, report) {
    const root = mkdtempSync(join(tmpdir(), "warplyn-server-architecture-"));
    assert.equal(dirname(resolve(root)), resolve(tmpdir()));

    try {
        mkdirSync(join(root, "packages", "server", "src"), { recursive: true });
        const fixtureFiles = {
            "packages/server/tsconfig.json": makeTypeScriptConfig(),
            ...files,
        };

        for (const [name, content] of Object.entries(fixtureFiles)) {
            const filePath = join(root, name);
            mkdirSync(dirname(filePath), { recursive: true });
            writeFileSync(filePath, content);
        }

        return await checkServerArchitecture({ root, exceptions, report });
    } finally {
        rmSync(root, { recursive: true, force: true });
    }
}


test(
    "allowed dependencies include shared contracts, ports, presentation and public Skill contracts",
    async () => {
        const result = await checkFixture(
            {
                "packages/server/src/application/use-case.ts": [
                    'import type { Article } from "@skladno/shared";',
                    'import type { Repository } from "./ports/article-repository.js";',
                ].join("\n"),
                "packages/server/src/application/ports/article-repository.ts":
                "export interface Repository {}\nexport function createRepository() { return {}; }\n",
                "packages/server/src/application/assistant/assistant.ts": [
                    'import type { Guidance } from "../skills/ports/skill-catalog.js";',
                    "export type AssistantGuidance = Guidance;",
                ].join("\n"),
                "packages/server/src/application/skills/ports/skill-catalog.ts": "export interface Guidance {}\n",
                "packages/server/src/infrastructure/article-repository.ts": [
                    'import { createRepository, type Repository } from "../application/ports/article-repository.js";',
                    "export class ArticleRepository implements Repository {",
                    "    readonly source = createRepository();",
                    "}",
                ].join("\n"),
                "packages/server/src/presentation/article-route.ts": [
                    'import { createArticleService, type ArticleService } from "../application/article-service.js";',
                    "export type RouteService = ArticleService;",
                    "export const routeService = createArticleService();",
                ].join("\n"),
                "packages/server/src/index.ts": [
                    'import { ArticleRepository } from "./infrastructure/article-repository.js";',
                    "export { ArticleRepository };",
                ].join("\n"),
                "packages/server/src/local-application.ts": [
                    'import { ArticleRepository } from "./infrastructure/article-repository.js";',
                    "export { ArticleRepository };",
                ].join("\n"),
                "packages/server/src/create-local-skills.ts":
                'import { Configuration } from "./infrastructure/configuration.js";\nexport { Configuration };\n',
                "packages/server/src/electron.ts": 'export { Configuration } from "./infrastructure/configuration.js";\n',
                "packages/server/src/application/article-service.ts":
                "export interface ArticleService {}\nexport function createArticleService() {}\n",
                "packages/server/src/infrastructure/configuration.ts": "export interface Configuration {}\nexport const Configuration = {};\n",
                "packages/shared/src/index.ts": "export interface Article {}\n",
            }
        );

        assert.deepEqual(result.errors, []);
        assert.equal(result.violationCount, 0);
    }
);


test(
    "neutral server contracts keep presentation clear of infrastructure without exceptions",
    async () => {
        const contractFiles = {
            "packages/server/src/contracts/server-config.ts": "export interface ServerConfig {}\n",
            "packages/server/src/contracts/diagnostics-writer.ts": "export interface DiagnosticsWriter {}\n",
            "packages/server/src/contracts/backup-bundle-transfers.ts": "export interface BackupBundleTransfers {}\n",
            "packages/server/src/infrastructure/configuration/config.ts": [
                'import type { ServerConfig } from "../../contracts/server-config.js";',
                "export function loadConfig(): ServerConfig { return {}; }",
            ].join("\n"),
            "packages/server/src/infrastructure/diagnostics/local-diagnostics.ts": [
                'import type { DiagnosticsWriter } from "../../contracts/diagnostics-writer.js";',
                "export function createDiagnostics(): DiagnosticsWriter { return {}; }",
            ].join("\n"),
            "packages/server/src/infrastructure/persistence/backup-transfers.ts": [
                'import type { BackupBundleTransfers } from "../../contracts/backup-bundle-transfers.js";',
                "export class BackupTransfers implements BackupBundleTransfers {}",
            ].join("\n"),
            "packages/server/src/presentation/server.ts": [
                'import type { ServerConfig } from "../contracts/server-config.js";',
                'import type { DiagnosticsWriter } from "../contracts/diagnostics-writer.js";',
                'import type { BackupBundleTransfers } from "../contracts/backup-bundle-transfers.js";',
                "export type ServerDependencies = [ServerConfig, DiagnosticsWriter, BackupBundleTransfers];",
            ].join("\n"),
            "packages/server/src/presentation/routes/backup-route.ts": [
                'import type { BackupBundleTransfers } from "../../contracts/backup-bundle-transfers.js";',
                "export type RouteTransfers = BackupBundleTransfers;",
            ].join("\n"),
            "packages/server/src/index.ts": [
                'import { loadConfig } from "./infrastructure/configuration/config.js";',
                'import { createDiagnostics } from "./infrastructure/diagnostics/local-diagnostics.js";',
                'import { BackupTransfers } from "./infrastructure/persistence/backup-transfers.js";',
                'import type { ServerDependencies } from "./presentation/server.js";',
                "export const compose = (): ServerDependencies => [loadConfig(), createDiagnostics(), new BackupTransfers()];",
            ].join("\n"),
        };

        const accepted = await checkFixture(contractFiles);
        assert.deepEqual(accepted.errors, []);
        assert.equal(accepted.exceptionCount, 0);
        assert.equal(accepted.violationCount, 0);

        const rejected = await checkFixture(
            {
                ...contractFiles,
                "packages/server/src/presentation/routes/invalid-route.ts": [
                    'import type { ServerConfig } from "../../infrastructure/configuration/config.js";',
                    "export type InvalidDependency = ServerConfig;",
                ].join("\n"),
            }
        );
        expectViolation(
            rejected,
            "server-presentation-no-infrastructure",
            "packages/server/src/presentation/routes/invalid-route.ts",
            "packages/server/src/infrastructure/configuration/config.ts"
        );
    }
);


test(
    "empty, nonproduction-only, incomplete and unparsed scans fail closed",
    async () => {
        const emptyResult = await checkFixture({}, noExceptions, makeReport([], { totalCruised: 0 }));
        assert.ok(emptyResult.errors.includes("Dependency-cruiser produced an empty graph; check the explicit source glob."));
        assert.ok(emptyResult.errors.includes("Dependency graph contains no production server source files."));

        const nonproductionResult = await checkFixture(
            {},
            noExceptions,
            makeReport(
                [
                    "packages/server/test-support/fixture.ts",
                ],
                { totalCruised: 1 }
            )
        );
        assert.ok(nonproductionResult.errors.includes("Dependency graph contains no production server source files."));

        const firstPath = "packages/server/src/application/first.ts";
        const secondPath = "packages/server/src/application/second.ts";
        const incompleteResult = await checkFixture(
            {
                [firstPath]: "export {};\n",
                [secondPath]: "export {};\n",
            },
            noExceptions,
            makeReport([firstPath], { totalCruised: 1 })
        );
        assert.ok(incompleteResult.errors.includes(`Dependency graph omitted production source files: ${secondPath}`));

        const unparsedResult = await checkFixture(
            {
                [firstPath]: "export {};\n",
            },
            noExceptions,
            makeReport([firstPath], { availableTypeScript: false, totalCruised: 1 })
        );
        assert.ok(unparsedResult.errors.includes("Dependency-cruiser cannot load the project's TypeScript compiler."));
    }
);


test(
    "test files and test support stay outside production architecture rules",
    async () => {
        const result = await checkFixture(
            {
                "packages/server/src/application/production.ts": [
                    'import type { Fixture } from "../../test-support/fixture.js";',
                    "export type ProductionFixture = Fixture;",
                ].join("\n"),
                "packages/server/src/application/imports.test.ts": 'import type { Config } from "../infrastructure/configuration.js";\n',
                "packages/server/src/application/imports.test-utils.ts": 'import type { Config } from "../infrastructure/configuration.js";\n',
                "packages/server/test-support/imports.ts": 'import type { Config } from "../src/infrastructure/configuration.js";\n',
                "packages/server/test-support/fixture.ts": "export interface Fixture {}\n",
                "packages/server/src/infrastructure/configuration.ts": "export interface Config {}\n",
            }
        );

        expectViolation(
            result,
            "server-production-no-test-support-imports",
            "packages/server/src/application/production.ts",
            "packages/server/test-support/fixture.ts"
        );
        assert.equal(result.productionSourceCount, 2);
        assert.equal(result.violationCount, 1);
    }
);


test(
    "production rules detect type and value imports, aliases, re-exports, dynamic imports and feature leaks",
    async () => {
        const result = await checkFixture(
            {
                "packages/server/src/application/use-case.ts": [
                    'import type { Config } from "../infrastructure/configuration.js";',
                    'import type { LanguageModel } from "ai";',
                    'import type { AnthropicClient } from "@anthropic-ai/sdk";',
                    'import type { NewProviderClient } from "@new-provider/sdk";',
                    'import "./missing-module.js";',
                    "export type { Config, LanguageModel };",
                    "export type { AnthropicClient, NewProviderClient };",
                ].join("\n"),
                "packages/server/src/application/alias-use-case.ts":
                'import { readConfig } from "@server-infra/configuration.js";\nexport { readConfig };\n',
                "packages/server/src/application/infrastructure/configuration.ts":
                "export function readConfig() {}\nexport interface Config {}\n",
                "packages/server/src/presentation/configuration-route.ts": [
                    'import type { Config } from "../infrastructure/configuration.js";',
                    "export type RouteConfig = Config;",
                ].join("\n"),
                "packages/server/src/application/assistant/skills/private-skill.ts": "export interface PrivateSkill {}\n",
                "packages/server/src/application/assistant/assistant-engine.ts": [
                    'import type { PrivateSkill } from "./skills/private-skill.js";',
                    'import "../skills/skill-manager.js";',
                    "export function runAssistant(skill: PrivateSkill) {}",
                ].join("\n"),
                "packages/server/src/application/assistant/editorial-bridge.ts": 'export * from "../editorial/services/editorial-service.js";\n',
                "packages/server/src/application/assistant/skills/recovery.ts":
                'import "../assistant-engine.js";\nimport "../../editorial/services/editorial-service.js";\n',
                "packages/server/src/application/editorial/services/editorial-service.ts": "export function editorialService() {}\n",
                "packages/server/src/application/editorial/workflow.ts": [
                    'const loadGuidance = () => import("../skills/contracts/guidance.js");',
                    'import "../assistant/assistant-engine.js";',
                    "export { loadGuidance };",
                ].join("\n"),
                "packages/server/src/application/presentation-leak.ts": 'import "../presentation/configuration-route.js";\n',
                "packages/server/src/unauthorized-composition.ts":
                'import { readConfig } from "./infrastructure/configuration.js";\nexport { readConfig };\n',
                "packages/server/src/helpers/bridge.ts": [
                    'import { readConfig } from "../infrastructure/configuration.js";',
                    'import type { AnthropicClient } from "@anthropic-ai/sdk";',
                    "export { readConfig };",
                    "export type { AnthropicClient };",
                ].join("\n"),
                "packages/server/src/root-sdk-import.ts":
                'import type { AnthropicClient } from "@anthropic-ai/sdk";\nexport type { AnthropicClient };\n',
                "packages/server/src/application/skills/skill-manager.ts":
                'import "../assistant/assistant-engine.js";\nimport "../editorial/services/editorial-service.js";\n',
                "packages/server/src/application/skills/contracts/guidance.ts": "export interface Guidance {}\n",
                "packages/server/src/application/model-execution/model-runner.ts": [
                    'import "../assistant/assistant-engine.js";',
                    'import "../articles/services/article-service.js";',
                    'import "../publishing/publish.js";',
                    'import "../errors/application-error.js";',
                    'import "../../infrastructure/configuration.js";',
                ].join("\n"),
                "packages/server/src/application/articles/services/article-service.ts": "export function createArticle() {}\n",
                "packages/server/src/application/articles/article-workflow.ts": 'import "../editorial/internal-rules.js";\n',
                "packages/server/src/application/articles/article-contract.ts": [
                    'import type { Workflow } from "../editorial/contracts/workflow.js";',
                    "export type ArticleWorkflow = Workflow;",
                ].join("\n"),
                "packages/server/src/application/publishing/publish.ts": "export function publish() {}\n",
                "packages/server/src/application/editorial/internal-rules.ts": "export const rules = {};\n",
                "packages/server/src/application/editorial/contracts/workflow.ts": "export interface Workflow {}\n",
                "packages/server/src/application/errors/application-error.ts": "export class ApplicationError extends Error {}\n",
                "packages/server/src/application/cycle-a.ts": 'import "./cycle-b.js";\n',
                "packages/server/src/application/cycle-b.ts": 'import "./cycle-a.js";\n',
                "packages/server/src/infrastructure/configuration.ts": "export interface Configuration {}\n",
                "packages/server/src/infrastructure/assistant/bridge.ts": 'import "../editorial/engine.js";\n',
                "packages/server/src/infrastructure/assistant/private.ts": "export {};\n",
                "packages/server/src/infrastructure/editorial/engine.ts": 'import "../assistant/private.js";\n',
                "packages/server/src/skills-stub.ts": "export interface Skill {}\n",
                "node_modules/ai/package.json": JSON.stringify({ name: "ai", main: "index.js", types: "index.d.ts" }),
                "node_modules/ai/index.js": "export {};\n",
                "node_modules/ai/index.d.ts": "export interface LanguageModel {}\n",
                "node_modules/@anthropic-ai/sdk/package.json": JSON.stringify(
                    {
                        name: "@anthropic-ai/sdk",
                        main: "index.js",
                        types: "index.d.ts",
                    }
                ),
                "node_modules/@anthropic-ai/sdk/index.js": "export {};\n",
                "node_modules/@anthropic-ai/sdk/index.d.ts": "export interface AnthropicClient {}\n",
                "node_modules/@new-provider/sdk/package.json": JSON.stringify(
                    {
                        name: "@new-provider/sdk",
                        main: "index.js",
                        types: "index.d.ts",
                    }
                ),
                "node_modules/@new-provider/sdk/index.js": "export {};\n",
                "node_modules/@new-provider/sdk/index.d.ts": "export interface NewProviderClient {}\n",
                "packages/server/src/infrastructure/editorial/adapters/ai-adapter.ts": [
                    'import { AnthropicClient } from "@anthropic-ai/sdk";',
                    "export { AnthropicClient };",
                ].join("\n"),
                "packages/shared/src/index.ts": "export interface Article {}\n",
            }
        );

        const expectedViolations = [
            ["server-application-no-infrastructure", "application/use-case.ts", "infrastructure/configuration.ts"],
            ["server-application-no-infrastructure", "application/alias-use-case.ts", "infrastructure/configuration.ts"],
            ["server-application-no-presentation", "application/presentation-leak.ts", "presentation/configuration-route.ts"],
            ["server-presentation-no-infrastructure", "presentation/configuration-route.ts", "infrastructure/configuration.ts"],
            ["server-provider-sdk-only-infrastructure", "application/use-case.ts", "node_modules/ai/index.js"],
            ["server-provider-sdk-only-infrastructure", "application/use-case.ts", "node_modules/@new-provider/sdk/index.js"],
            ["server-provider-sdk-only-infrastructure", "root-sdk-import.ts", "node_modules/@anthropic-ai/sdk/index.js"],
            ["server-provider-sdk-only-infrastructure", "helpers/bridge.ts", "node_modules/@anthropic-ai/sdk/index.js"],
            ["server-assistant-no-editorial-imports", "application/assistant/editorial-bridge.ts", "application/editorial/services/editorial-service.ts"],
            ["server-assistant-no-editorial-imports", "infrastructure/assistant/bridge.ts", "infrastructure/editorial/engine.ts"],
            ["server-editorial-no-assistant-imports", "application/editorial/workflow.ts", "application/assistant/assistant-engine.ts"],
            ["server-editorial-no-assistant-imports", "infrastructure/editorial/engine.ts", "infrastructure/assistant/private.ts"],
            ["server-infrastructure-only-named-entrypoints", "unauthorized-composition.ts", "infrastructure/configuration.ts"],
            ["server-infrastructure-only-named-entrypoints", "helpers/bridge.ts", "infrastructure/configuration.ts"],
            ["server-assistant-no-private-skill-imports", "application/assistant/assistant-engine.ts", "application/assistant/skills/private-skill.ts"],
            ["server-assistant-only-public-skill-contracts", "application/assistant/assistant-engine.ts", "application/skills/skill-manager.ts"],
            ["server-editorial-no-skill-imports", "application/editorial/workflow.ts", "application/skills/contracts/guidance.ts"],
            ["server-skills-no-assistant-execution-imports", "application/assistant/skills/recovery.ts", "application/assistant/assistant-engine.ts"],
            ["server-skills-no-editorial-imports", "application/assistant/skills/recovery.ts", "application/editorial/services/editorial-service.ts"],
            ["server-model-execution-no-feature-imports", "application/model-execution/model-runner.ts", "application/assistant/assistant-engine.ts"],
            ["server-model-execution-no-feature-imports", "application/model-execution/model-runner.ts", "application/articles/services/article-service.ts"],
            ["server-model-execution-no-feature-imports", "application/model-execution/model-runner.ts", "application/publishing/publish.ts"],
            ["server-model-execution-no-feature-imports", "application/model-execution/model-runner.ts", "infrastructure/configuration.ts"],
            ["server-feature-imports-only-public-contracts", "application/articles/article-workflow.ts", "application/editorial/internal-rules.ts"],
            ["server-no-cycles", "application/cycle-a.ts", "application/cycle-b.ts"],
            ["server-no-unresolved-imports", "application/use-case.ts", "./missing-module.js"],
        ];

        for (const [rule, source, target] of expectedViolations) {
            const sourcePath = `packages/server/src/${source}`;
            const targetPath = target.startsWith("node_modules/") || target.startsWith("./")
                ? target
                : `packages/server/src/${target}`;
            expectViolation(result, rule, sourcePath, targetPath);
        }
    }
);


test(
    "exact live exceptions pass while new, stale, broad and ownerless exceptions fail",
    async () => {
        const sourcePath = "packages/server/src/application/use-case.ts";
        const targetPath = "packages/server/src/infrastructure/configuration.ts";
        const files = {
            [sourcePath]: 'import type { Configuration } from "../infrastructure/configuration.js";\n',
            [targetPath]: "export interface Configuration {}\n",
        };
        const exactException = {
            schemaVersion: 1,
            exceptions: [
                {
                    rule: "server-application-no-infrastructure",
                    from: sourcePath,
                    to: targetPath,
                    owner: "Server boundary migration",
                    removalIssue,
                    reason: "Temporary fixture edge with an assigned removal issue.",
                }
            ],
        };

        const liveExceptionResult = await checkFixture(files, exactException);
        assert.deepEqual(liveExceptionResult.errors, []);
        assert.equal(liveExceptionResult.exceptionCount, 1);

        const newEdgeResult = await checkFixture(files);
        assert.ok(newEdgeResult.errors.some((error) => error.includes("New server-application-no-infrastructure edge")));

        const staleExceptionResult = await checkFixture(
            {
                [sourcePath]: "export const useCase = true;\n",
            },
            exactException
        );
        assert.ok(staleExceptionResult.errors.some((error) => error.includes("Obsolete exception")));

        const invalidExceptionResult = await checkFixture(
            files,
            {
                schemaVersion: 1,
                exceptions: [
                    { ...exactException.exceptions[0], from: "packages/server/src/application/*.ts" },
                    { ...exactException.exceptions[0], to: "packages/server/src/infrastructure/other.ts", owner: " " },
                    { ...exactException.exceptions[0], reason: "", removalIssue: "" },
                    exactException.exceptions[0],
                    exactException.exceptions[0],
                ],
            }
        );
        assert.ok(invalidExceptionResult.errors.some((error) => error.includes("Exception must name exact source and target paths")));
        assert.ok(invalidExceptionResult.errors.some((error) => error.includes("Exception has no owner")));
        assert.ok(invalidExceptionResult.errors.some((error) => error.includes("Exception has no reason")));
        assert.ok(invalidExceptionResult.errors.some((error) => error.includes("Exception has no valid removal issue")));
        assert.ok(invalidExceptionResult.errors.some((error) => error.includes("Duplicate exception")));
    }
);


test(
    "unresolved imports cannot be excepted",
    async () => {
        const result = await checkFixture(
            {
                "packages/server/src/application/use-case.ts": 'import "./missing-module.js";\n',
            },
            {
                schemaVersion: 1,
                exceptions: [
                    {
                        rule: "server-no-unresolved-imports",
                        from: "packages/server/src/application/use-case.ts",
                        to: "packages/server/src/application/missing-module.js",
                        owner: "Test",
                        removalIssue,
                        reason: "The fixture must prove unresolved paths are never excepted.",
                    }
                ],
            }
        );

        assert.ok(result.errors.some((error) => error.includes("Unresolved imports cannot be excepted.")));
        assert.ok(result.errors.some((error) => error.includes("New server-no-unresolved-imports edge")));
    }
);
