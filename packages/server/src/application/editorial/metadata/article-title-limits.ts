export const articleTitleLimits = {
    maxTitleLength: 120,
    maxAcceptedTitleCodePoints: 120,
    maxContextCodePoints: 12_000,
    maxAlternativePassageLength: 2_000,
    alternativeCount: 3,
    minContextLetters: 80,
    minContextUniqueWords: 12,
    minContextIdeographs: 40,
} as const;
