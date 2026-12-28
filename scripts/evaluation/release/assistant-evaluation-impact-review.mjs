import { summarizeImpact } from "./assistant-evaluation-impact.mjs";


const packageMetadata = /^packages\/(server|shared)\/(?:package|tsconfig(?:\.test|\.fixtures)?)\.json$/u;
const serverEntry = /^packages\/server\/src\/(?:index|electron|local-application|create-local-skills)\.ts$/u;
const applicationEntries = new Set(
    [
        "application-model-resolver",
        "application-service-contracts",
        "application-service-integration",
        "application-service-stores",
        "application-services",
        "application-settings-dependencies",
        "application-skill-services",
        "create-action-capability-handlers",
        "create-application-services-options",
        "create-application-services",
        "create-editorial-capability-streamer",
        "request-timeout"
    ].map((name) => `packages/server/src/application/${name}.ts`)
);
const serverServices = /^packages\/server\/src\/application\/(articles|errors|publishing|requests|settings|telemetry)\/.+\.ts$/u;
const serverInfrastructure = /^packages\/server\/src\/infrastructure\/(composition|configuration|diagnostics|electron|lifecycle)\/.+\.ts$/u;
const serverContracts = /^packages\/server\/src\/contracts\/[\w-]+\.ts$/u;
const sharedContracts = /^packages\/shared\/src\/(application|articles|cross-cutting|editorial|persistence|publishing|settings|style|telemetry)\/.+\.ts$/u;


function ownerFor(path) {
    if (packageMetadata.test(path))
        return "package configuration";

    if (serverEntry.test(path) || applicationEntries.has(path))
        return "server composition";

    if (serverContracts.test(path) || path === "packages/shared/src/index.ts")
        return "public contracts";

    return serverServices.exec(path)?.[1] ?? serverInfrastructure.exec(path)?.[1] ?? sharedContracts.exec(path)?.[1];
}


function reviewMatch(match) {
    if (match.category !== "uncertain")
        return match;

    const owner = ownerFor(match.path);
    if (!owner)
        return match;

    return { ...match, category: "cross-cutting", changeType: "runtime", owner };
}


export function reviewAssistantImpact(impact) {
    return summarizeImpact(impact.matches.map(reviewMatch));
}
