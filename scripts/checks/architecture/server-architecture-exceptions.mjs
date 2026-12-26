const exceptionSchemaVersion = 1;


const unresolvableRule = "server-no-unresolved-imports";


const githubIssuePattern = /^https:\/\/github\.com\/punk-link\/warplyn\/issues\/\d+$/;


const forbiddenPathCharacters = ["?", "*", "[", "]", "\\"];


function violationKey(ruleName, from, to) {
    return JSON.stringify([ruleName, from, to]);
}


function isExactManifestPath(value) {
    if (typeof value !== "string")
        return false;

    const segments = value.split("/");
    return segments.every((segment) => segment.length > 0 && segment !== "." && segment !== "..") &&
        !forbiddenPathCharacters.some((character) => value.includes(character));
}


function validateExceptions(exceptions, knownRuleNames) {
    const errors = [];
    const seen = new Set();

    if (!exceptions || exceptions.schemaVersion !== exceptionSchemaVersion || !Array.isArray(exceptions.exceptions))
        return ["Legacy exception file has an unsupported or invalid schema."];

    for (const exception of exceptions.exceptions) {
        errors.push(...inspectException(exception, knownRuleNames));
        const ruleName = exception?.rule;
        const key = violationKey(ruleName, exception?.from, exception?.to);
        if (seen.has(key))
            errors.push(`Duplicate exception: ${String(exception?.from)} -> ${String(exception?.to)} (${ruleName})`);

        seen.add(key);
    }

    return errors;
}


function inspectException(exception, knownRuleNames) {
    const errors = [];
    const ruleName = exception?.rule;
    if (!knownRuleNames.has(ruleName))
        errors.push(`Exception names unknown rule: ${ruleName ?? "(missing)"}`);

    if (ruleName === unresolvableRule)
        errors.push("Unresolved imports cannot be excepted.");

    if (!hasExactExceptionPaths(exception))
        errors.push(`Exception must name exact source and target paths: ${String(exception?.from)} -> ${String(exception?.to)}`);

    if (!hasNonemptyText(exception?.owner))
        errors.push(`Exception has no owner: ${String(exception?.from)} -> ${String(exception?.to)}`);

    if (!hasNonemptyText(exception?.reason))
        errors.push(`Exception has no reason: ${String(exception?.from)} -> ${String(exception?.to)}`);

    if (typeof exception?.removalIssue !== "string" || !githubIssuePattern.test(exception.removalIssue))
        errors.push(`Exception has no valid removal issue: ${String(exception?.from)} -> ${String(exception?.to)}`);

    return errors;
}


function hasNonemptyText(value) {
    return typeof value === "string" && value.trim().length > 0;
}


function hasExactExceptionPaths(exception) {
    const exactSourcePath = isExactManifestPath(exception?.from) &&
            exception.from.startsWith("packages/server/src/");
    const exactTargetPath = isExactManifestPath(exception?.to) &&
            (exception.to.startsWith("packages/server/src/") || exception.to.startsWith("node_modules/"));
    const exactPaths = exactSourcePath && exactTargetPath;

    return exactPaths;
}


export { validateExceptions, violationKey, inspectExceptedViolations };


function inspectExceptedViolations(currentViolations, exceptions) {
    const errors = [];
    const liveKeys = new Set(
        currentViolations.map(
            (violation) =>
                violationKey(violation.rule?.name, violation.from, violation.to)
        )
    );
    const exceptionEntries = Array.isArray(exceptions?.exceptions) ? exceptions.exceptions : [];
    const exceptionsByKey = new Map(
        exceptionEntries.map(
            (exception) => [
                violationKey(exception.rule, exception.from, exception.to),
                exception,
            ]
        )
    );
    for (const violation of currentViolations) {
        const key = violationKey(violation.rule?.name, violation.from, violation.to);
        if (!exceptionsByKey.has(key))
            errors.push(`New ${violation.rule?.name ?? "unknown"} edge: ${violation.from} -> ${violation.to}`);
    }

    for (const [key, exception] of exceptionsByKey) {
        if (!liveKeys.has(key))
            errors.push(`Obsolete exception: ${exception.from} -> ${exception.to} (${exception.rule})`);
    }

    return { errors, exceptionCount: exceptionEntries.length };
}
