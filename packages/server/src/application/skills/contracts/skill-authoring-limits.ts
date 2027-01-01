export const skillAuthoringLimits = {
    minIdLength: 3,
    maxIdLength: 64,
    maxMarkdownCodeUnits: 96 * 1024,
    maxPackageBytes: 96 * 1024,
    maxNameLength: 80,
    maxDescriptionLength: 280,
} as const;
