const generatedIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/iu;
const generatedTimestampPattern = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/u;


export function normalizeModelCallFixtureData(value: unknown): unknown {
    if (Array.isArray(value))
        return value.map(normalizeModelCallFixtureData);

    if (typeof value === "string") {
        if (generatedIdPattern.test(value))
            return "<generated-id>";

        if (generatedTimestampPattern.test(value))
            return "<generated-timestamp>";

        return value;
    }

    if (value && typeof value === "object")
        return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, normalizeModelCallFixtureData(item)]));

    return value;
}
