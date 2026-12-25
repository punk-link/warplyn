import type { SkillPackageIssue } from "../packages/skill-package-issue.js";


export interface AuthorSkillPackageStatus {
    directory: string;
    issues: readonly SkillPackageIssue[];
}
