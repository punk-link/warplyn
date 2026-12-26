import { serverFeaturePublicApi } from "./scripts/checks/architecture/server-feature-public-api.mjs";


const publicSkillEntrypoints = [...serverFeaturePublicApi]
    .filter((source) => source.startsWith("packages/server/src/application/skills/"))
    .map((source) => source.replaceAll(".", "\\."));
const publicSkillEntrypointsPath = `^(?:${publicSkillEntrypoints.join("|")})$`;
const server = "^packages/server/src/";
const productionServer = "^packages/server/src/(?!test-support/)";
const application = "^packages/server/src/application/";
const infrastructure = "^packages/server/src/infrastructure/";
const presentation = "^packages/server/src/presentation/";
const assistant = "^packages/server/src/(?:application/assistant/|infrastructure/assistant/)";
const assistantSkills = "^packages/server/src/application/assistant/skills/";
const editorial = "^packages/server/src/(?:application/editorial/|infrastructure/editorial/)";
const publicSkills = "^packages/server/src/application/skills/";
const testSupport = "^packages/(?:server/(?:tests|test-support)/|ai-evaluation/)";
const trustedAiAdapters = [
    "^packages/server/src/infrastructure/(?:editorial/(?:adapters|engines)/|",
    "assistant/ai-sdk-assistant(?:-agent|-executor|-action-intent-verifier)?\\.ts$|model-execution/)",
].join("");
const allowedInfrastructureEntrypointsPath = [
    "^packages/server/src/(?:application/|presentation/|infrastructure/|",
    "index\\.ts$|local-application\\.ts$|create-local-skills\\.ts$|electron\\.ts$|test-support/)",
].join("");
const providerSdkPath = [
    "^node_modules/(?:",
    "ai/|@ai-sdk/|@vercel/|@anthropic-ai/|",
    "@google/(?:generative-ai|genai)/|@aws-sdk/|openai/|",
    "@cohere-ai/|cohere-ai/|@mistralai/|@azure/ai-inference/)",
].join("");


export default {
    forbidden: [
        {
            name: "server-application-no-infrastructure",
            severity: "error",
            comment: "Application code depends on ports; composition binds infrastructure.",
            from: { path: application },
            to: { path: infrastructure },
        },
        {
            name: "server-application-no-presentation",
            severity: "error",
            comment: "Application use cases do not depend on transports.",
            from: { path: application },
            to: { path: presentation },
        },
        {
            name: "server-presentation-no-infrastructure",
            severity: "error",
            comment: "Presentation consumes injected application contracts, not infrastructure implementations.",
            from: { path: presentation },
            to: { path: infrastructure },
        },
        {
            name: "server-infrastructure-only-named-entrypoints",
            severity: "error",
            comment: "Infrastructure imports stay inside infrastructure or four reviewed composition and facade entrypoints.",
            from: {
                path: server,
                pathNot: allowedInfrastructureEntrypointsPath,
            },
            to: { path: infrastructure },
        },
        {
            name: "server-provider-sdk-only-infrastructure",
            severity: "error",
            comment: "AI SDK and provider packages stay in model adapters, including Assistant agent execution.",
            from: {
                path: productionServer,
                pathNot: trustedAiAdapters,
            },
            to: { path: providerSdkPath },
        },
        {
            name: "server-production-no-test-support-imports",
            severity: "error",
            comment: "Production modules cannot depend on test-support fixtures or helpers.",
            from: { path: productionServer },
            to: { path: testSupport },
        },
        {
            name: "server-assistant-no-editorial-imports",
            severity: "error",
            comment: "Assistant consumes public capability contracts, not Editorial implementation or events.",
            from: { path: assistant, pathNot: assistantSkills },
            to: { path: editorial },
        },
        {
            name: "server-editorial-no-assistant-imports",
            severity: "error",
            comment: "Editorial accepts resolved guidance without importing Assistant or Skill implementation.",
            from: { path: editorial },
            to: { path: assistant, pathNot: assistantSkills },
        },
        {
            name: "server-skills-no-editorial-imports",
            severity: "error",
            comment: "Skills do not depend on Editorial workflows.",
            from: { path: "^packages/server/src/application/(?:assistant/skills|skills)/" },
            to: { path: editorial },
        },
        {
            name: "server-assistant-no-private-skill-imports",
            severity: "error",
            comment: "Assistant uses public Skill contracts rather than Skill internals.",
            from: { path: assistant, pathNot: assistantSkills },
            to: { path: assistantSkills },
        },
        {
            name: "server-assistant-only-public-skill-contracts",
            severity: "error",
            comment: "Cross-feature Skill imports use explicitly declared public entry points.",
            from: { path: assistant, pathNot: assistantSkills },
            to: { path: publicSkills, pathNot: publicSkillEntrypointsPath },
        },
        {
            name: "server-editorial-no-skill-imports",
            severity: "error",
            comment: "Editorial receives resolved guidance through its request contract.",
            from: { path: editorial },
            to: { path: "^packages/server/src/application/(?:assistant/skills|skills)/" },
        },
        {
            name: "server-skills-no-assistant-execution-imports",
            severity: "error",
            comment: "Skill recovery uses injected request status and cannot import Assistant execution.",
            from: { path: "^packages/server/src/application/(?:assistant/skills|skills)/" },
            to: { path: assistant, pathNot: assistantSkills },
        },
        {
            name: "server-model-execution-no-feature-imports",
            severity: "error",
            comment: "Provider-neutral model execution imports no server modules except shared errors and its own contracts.",
            from: { path: "^packages/server/src/application/model-execution/" },
            to: {
                path: server,
                pathNot: "^packages/server/src/application/(?:errors/|model-execution/)",
            },
        },
        {
            name: "server-no-cycles",
            severity: "error",
            comment: "Production server modules have an acyclic dependency graph.",
            from: { path: productionServer },
            to: { circular: true },
        },
        {
            name: "server-no-unresolved-imports",
            severity: "error",
            comment: "Every production import resolves under the server tsconfig and NodeNext rules.",
            from: { path: productionServer },
            to: { couldNotResolve: true },
        },
    ],
    options: {
        tsConfig: { fileName: "packages/server/tsconfig.json" },
        tsPreCompilationDeps: true,
        detectImportsInAmbientModules: true,
        moduleSystems: ["es6"],
        enhancedResolveOptions: {
            extensions: [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".json"],
        },
        exclude: "\\.test(?:-utils)?\\.(?:[cm]?[jt]s|[jt]sx)$",
        doNotFollow: "^packages/shared/src/",
    },
};
