import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

import type { AssistantSkillPackage } from "../../../application/skills/catalog/entities/assistant-skill-package.js";
import { normalizeSkillName } from "../../../application/skills/packages/normalize-skill-name.js";
import { loadSkillPackage } from "./load-skill-package.js";


export class FileAssistantSkillPackageFiles {
    constructor(
        private readonly id: string,
        private readonly root: string,
        private readonly reserved: () => { ids: readonly string[]; names: readonly string[] },
        private readonly packages: () => Iterable<AssistantSkillPackage>,
    ) { }


    readFiles(directory: string): Readonly<Record<string, string>> | undefined {
        if (!this.loadByDirectory(directory))
            return undefined;

        const root = this.packageRoot(directory);
        const files: Record<string, string> = { "SKILL.md": readFileSync(resolve(root, "SKILL.md"), "utf8") };
        const references = resolve(root, "references");
        if (!existsSync(references))
            return files;

        for (const entry of readdirSync(references, { withFileTypes: true })) {
            if (!entry.isFile())
                return undefined;

            files[`references/${entry.name}`] = readFileSync(resolve(references, entry.name), "utf8");
        }

        return files;
    }


    loadByDirectory(directory: string): AssistantSkillPackage | undefined {
        const reserved = this.reserved();
        const parsed = loadSkillPackage({ root: this.packageRoot(directory), source: this.id, reservedIds: reserved.ids, reservedNames: reserved.names });
        return parsed.ok ? parsed.skillPackage : undefined;
    }


    isAvailable(skillPackage: AssistantSkillPackage, replacedId?: string): boolean {
        return !Array.from(this.packages()).some(
            (candidate) => candidate.reference.id !== replacedId &&
            (candidate.reference.id === skillPackage.reference.id || normalizeSkillName(candidate.name) === normalizeSkillName(skillPackage.name))
        );
    }


    packageRoot(directory: string): string {
        const root = resolve(this.root, directory);
        if (dirname(root) !== resolve(this.root))
            throw new Error("invalid_skill_package");

        return root;
    }


    writeStaged(staged: string, files: Readonly<Record<string, string>>): void {
        if (existsSync(staged))
            rmSync(staged, { recursive: true, force: true });

        for (const [relativePath, content] of Object.entries(files)) {
            if (relativePath !== "SKILL.md" && (!relativePath.startsWith("references/") || !relativePath.endsWith(".md") || relativePath.includes("..")))
                throw new Error("invalid_skill_package");

            const path = resolve(staged, relativePath);
            if (dirname(path) !== staged && dirname(dirname(path)) !== staged)
                throw new Error("invalid_skill_package");

            mkdirSync(dirname(path), { recursive: true });
            writeFileSync(path, content, { encoding: "utf8", mode: 0o600, flag: "wx" });
        }
    }


    sameFiles(left: Readonly<Record<string, string>>, right?: Readonly<Record<string, string>>): boolean {
        if (!right)
            return false;

        return Object.keys(left).length === Object.keys(right).length &&
            Object.entries(left).every(([path, content]) => right[path] === content);
    }
}
