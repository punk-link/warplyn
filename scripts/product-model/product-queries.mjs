import { relative, resolve } from "node:path";


function repositoryPath(input) {
    const path = relative(process.cwd(), resolve(input.replaceAll("\\", "/"))).replaceAll("\\", "/");
    if (!input.trim() || path === ".." || path.startsWith("../"))
        throw new Error(`Expected a path inside the repository: ${input}`);

    return path;
}


function matchesOwner(paths, owner) {
    return paths.some((path) => !path || path === owner || path.startsWith(`${owner}/`) || owner.startsWith(`${path}/`));
}


function areaImpact({ area, capabilities, scenarios }, paths, full) {
    const matched = capabilities.filter(({ owners }) => owners.some((owner) => matchesOwner(paths, owner)));
    if (!matched.length)
        return [];

    const ids = new Set(matched.map(({ id }) => id));
    const checks = scenarios.filter(({ capabilityIds }) => capabilityIds.some((id) => ids.has(id)));
    if (full)
        return [{ area, capabilities: matched, scenarios: checks }];

    return [
        {
            area,
            capabilities: matched.map(({ id, title, status }) => ({ id, title, status })),
            scenarios: checks.map(({ id, title, capabilityIds }) => ({ id, title, capabilityIds })),
        }
    ];
}


export function productImpact(areas, args) {
    const full = args.includes("--full");
    const paths = args.filter((arg) => arg !== "--full").map(repositoryPath);
    return areas.flatMap((area) => areaImpact(area, paths, full));
}


export function lookupProduct(areas, ids) {
    if (!ids.length)
        throw new Error("Provide at least one capability or scenario ID.");

    const requested = new Set(ids);
    const missing = new Set(ids);
    const results = [];
    for (const { area, capabilities, scenarios } of areas) {
        const found = capabilities.filter(({ id }) => requested.has(id));
        const checks = scenarios.filter(({ id }) => requested.has(id));
        for (const { id } of [...found, ...checks])
            missing.delete(id);

        if (found.length || checks.length)
            results.push({ area, capabilities: found, scenarios: checks });
    }

    if (missing.size)
        throw new Error(`Unknown product IDs: ${[...missing].join(", ")}`);

    return results;
}
