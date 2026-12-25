export interface PendingSkillChange {
    requestId: string;
    skillId: string;
    previousFiles?: Readonly<Record<string, string>>;
    nextFiles?: Readonly<Record<string, string>>;
}
