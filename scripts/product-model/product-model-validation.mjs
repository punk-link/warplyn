import { stat } from "node:fs/promises";
import { resolve, relative } from "node:path";
import process from "node:process";


const root = process.cwd();


function relativePath(path) {
    return relative(root, path).replaceAll("\\", "/");
}


function errorsFor(validator) {
    return (validator.errors ?? [])
        .map((error) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`)
        .join("; ");
}


async function exists(path) {
    try {
        await stat(path);

        return true;
    } catch {
        return false;
    }
}


async function validateArea(area, path, validator, allCapabilityIds, evidenceMarkers) {
    if (!validator(area))
        return [`${relativePath(path)}: ${errorsFor(validator)}`];

    const capabilities = await validateCapabilities(area, path, allCapabilityIds);
    const scenarios = await validateScenarios(area, path, capabilities.ids, evidenceMarkers);

    return [...capabilities.failures, ...scenarios];
}


async function validateCapabilities(area, path, allCapabilityIds) {
    const failures = [];
    const capabilityIds = new Set();
    const covered = new Set(area.scenarios.flatMap((scenario) => scenario.capabilityIds));
    for (const capability of area.capabilities ?? []) {
        if (capabilityIds.has(capability.id))
            failures.push(`${relativePath(path)}: duplicate capability ID ${capability.id}`);

        capabilityIds.add(capability.id);
        failures.push(...validateCapabilityStatus(capability, covered, path));
        failures.push(...await validateCapabilityOwners(capability, path));
        failures.push(...validateRelatedCapabilities(capability, path, allCapabilityIds));
    }

    return { ids: capabilityIds, failures };
}


async function validateCapabilityOwners(capability, path) {
    const failures = [];
    for (const owner of capability.owners ?? []) {
        if (!await exists(resolve(root, owner)))
            failures.push(`${relativePath(path)}: ${capability.id} references missing owner ${owner}`);
    }

    return failures;
}


function validateRelatedCapabilities(capability, path, allCapabilityIds) {
    const failures = [];
    for (const relatedId of capability.relatedCapabilityIds ?? []) {
        if (!allCapabilityIds.has(relatedId))
            failures.push(`${relativePath(path)}: ${capability.id} references unknown related capability ${relatedId}`);
    }

    return failures;
}


function validateCapabilityStatus(capability, covered, path) {
    const failures = [];
    if (capability.status === "implemented" && !covered.has(capability.id))
        failures.push(`${relativePath(path)}: implemented capability ${capability.id} needs a scenario`);

    if (capability.status === "partial" && !capability.limitations?.some((text) => text.trim()))
        failures.push(`${relativePath(path)}: partial capability ${capability.id} needs a concrete limitation`);

    if (capability.status === "deferred" && !capability.tracking)
        failures.push(`${relativePath(path)}: deferred capability ${capability.id} needs tracking`);

    if (capability.status === "retired" && !capability.decision)
        failures.push(`${relativePath(path)}: retired capability ${capability.id} needs a decision`);

    return failures;
}


async function validateScenarios(area, path, capabilityIds, evidenceMarkers) {
    const failures = [];
    const scenarioIds = new Set();
    for (const scenario of area.scenarios ?? []) {
        if (scenarioIds.has(scenario.id))
            failures.push(`${relativePath(path)}: duplicate scenario ID ${scenario.id}`);

        scenarioIds.add(scenario.id);
        failures.push(...validateScenarioCapabilities(scenario, path, capabilityIds));

        failures.push(...await validateScenarioEvidence(scenario, path, evidenceMarkers));
    }

    return failures;
}


function validateScenarioCapabilities(scenario, path, capabilityIds) {
    const failures = [];
    for (const capabilityId of scenario.capabilityIds ?? []) {
        if (!capabilityIds.has(capabilityId))
            failures.push(`${relativePath(path)}: scenario ${scenario.id} references unknown capability ${capabilityId}`);
    }

    return failures;
}


async function validateScenarioEvidence(scenario, path, evidenceMarkers) {
    const failures = [];
    const evidencePath = resolve(root, scenario.evidence?.path ?? "");
    if (!await exists(evidencePath)) {
        failures.push(`${relativePath(path)}: scenario ${scenario.id} references missing evidence ${scenario.evidence?.path}`);
        return failures;
    }

    if (scenario.evidence?.kind === "automated") {
        if (!evidenceMarkers.has(evidencePath))
            failures.push(
                `${relativePath(path)}: automated scenario ${scenario.id} references evidence outside a tested workspace source ${scenario.evidence.path}`
            );
        else if (!evidenceMarkers.get(evidencePath).has(scenario.id))
            failures.push(`${relativePath(path)}: automated scenario ${scenario.id} is not marked in ${scenario.evidence.path}`);
    }

    return failures;
}


export { validateArea, relativePath, exists };
