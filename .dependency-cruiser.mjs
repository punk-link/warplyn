const server = "^packages/server/src/";
const application = "^packages/server/src/application/";
const infrastructure = "^packages/server/src/infrastructure/";
const presentation = "^packages/server/src/presentation/";
const assistant = "^packages/server/src/application/assistant/";
const assistantSkills = "^packages/server/src/application/assistant/skills/";
const editorial = "^packages/server/src/application/editorial/";
const publicSkills = "^packages/server/src/application/skills/";
const allowedInfrastructureEntrypointsPath = [
    "^packages/server/src/(?:application/|presentation/|infrastructure/|",
    "index\\.ts$|local-application\\.ts$|create-local-skills\\.ts$|electron\\.ts$)",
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
            comment: "AI SDK and provider packages are imported only by infrastructure adapters.",
            from: {
                path: server,
                pathNot: infrastructure,
            },
            to: { path: providerSdkPath },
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
            comment: "Cross-feature Skill imports use the explicitly public contracts directory.",
            from: { path: assistant, pathNot: assistantSkills },
            to: { path: publicSkills, pathNot: "^packages/server/src/application/skills/contracts/" },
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
            comment: "Provider-neutral model execution imports no product features or other application modules except shared errors.",
            from: { path: "^packages/server/src/application/model-execution/" },
            to: {
                path: "^packages/server/src/application/",
                pathNot: "^packages/server/src/application/(?:errors/|model-execution/)",
            },
        },
        {
            name: "server-no-cycles",
            severity: "error",
            comment: "Production server modules have an acyclic dependency graph.",
            from: { path: server },
            to: { circular: true },
        },
        {
            name: "server-no-unresolved-imports",
            severity: "error",
            comment: "Every production import resolves under the server tsconfig and NodeNext rules.",
            from: { path: server },
            to: { couldNotResolve: true },
        },
    ],
    options: {
        tsConfig: { fileName: "packages/server/tsconfig.json" },
        tsPreCompilationDeps: true,
        detectImportsInAmbientModules: true,
        moduleSystems: ["es6"],
        enhancedResolveOptions: {
            extensions: [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json"],
        },
        exclude: "(?:^|/)test-support/|\\.test(?:-utils)?\\.ts$",
        doNotFollow: "^packages/shared/src/",
    },
};
