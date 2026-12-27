import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, type Dirent } from "node:fs";
import { randomUUID } from "node:crypto";
import { dirname, resolve } from "node:path";

import type { AssistantSkillReference, AssistantSkillSummary } from "@skladno/shared";

import type { AssistantSkillPackage } from "../../../application/skills/catalog/entities/assistant-skill-package.js";
import type { AuthorSkillPackageStatus } from "../../../application/skills/authoring/author-skill-package-status.js";
import { normalizeSkillName } from "../../../application/skills/packages/normalize-skill-name.js";
import { loadSkillPackage } from "./load-skill-package.js";
import { FileAssistantSkillPackageFiles } from "./file-assistant-skill-package-files.js";
import { success } from "../../../application/errors/application-result.js";
import { skillWriteFailure, unwrapSkillWrite, type SkillWriteResult } from "../../../application/skills/authoring/results/skill-write-result.js";
import type { AuthorSkillSource } from "../../../application/skills/authoring/ports/author-skill-source.js";


export class FileAssistantSkillSource implements AuthorSkillSource {
    private packages = new Map<string, AssistantSkillPackage>();


    private readonly packageFiles: FileAssistantSkillPackageFiles;


    private invalid: AuthorSkillPackageStatus[] = [];


    constructor(
        readonly id: string,
        private readonly root: string,
        private readonly reserved: () => { ids: readonly string[]; names: readonly string[] } = () => ({ ids: [], names: [] }),
    ) {
        this.packageFiles = new FileAssistantSkillPackageFiles(this.id, this.root, this.reserved, () => this.packages.values());
    }


    summaries(): readonly AssistantSkillSummary[] {
        this.refresh();
        return [...this.packages.values()].map(
            ({ reference, name, description, execution, scopes, presentation }) =>
                ({ reference, name, description, execution, scopes, presentation })
        );
    }


    load(reference: AssistantSkillReference): AssistantSkillPackage | undefined {
        this.refresh();
        const loaded = this.packages.get(reference.id);
        return loaded && loaded.reference.source === reference.source && loaded.reference.version === reference.version ? loaded : undefined;
    }


    get(id: string): AssistantSkillPackage | undefined {
        this.refresh();
        return this.packages.get(id);
    }


    directoryPath(id: string): string | undefined {
        return this.packageFiles.loadByDirectory(id) ? this.packageFiles.packageRoot(id) : undefined;
    }


    readFiles(directory: string): Readonly<Record<string, string>> | undefined {
        return this.packageFiles.readFiles(directory);
    }


    status(): readonly AuthorSkillPackageStatus[] {
        this.refresh();
        return this.invalid;
    }


    refresh(): void {
        this.packages = new Map();
        this.invalid = [];
        if (!existsSync(this.root))
            return;

        const reserved = this.reserved();
        const names = new Set<string>();
        for (const entry of readdirSync(this.root, { withFileTypes: true }).sort((left, right) => left.name.localeCompare(right.name)))
            this.loadEntry(entry, reserved, names);
    }


    private loadEntry(entry: Dirent, reserved: { ids: readonly string[]; names: readonly string[] }, names: Set<string>): void {
        if (entry.name.endsWith(".staged") || entry.name.endsWith(".previous"))
            return;

        if (!entry.isDirectory()) {
            this.invalid.push({ directory: entry.name, issues: [{ code: "unsafe_package", messageId: "skills.validation.unsafe_package" }] });
            return;
        }

        const parsed = loadSkillPackage({ root: resolve(this.root, entry.name), source: this.id, reservedIds: reserved.ids, reservedNames: reserved.names });
        if (!parsed.ok) {
            this.invalid.push({ directory: entry.name, issues: parsed.issues });
            return;
        }

        if (this.packages.has(parsed.skillPackage.reference.id) || names.has(normalizeSkillName(parsed.skillPackage.name))) {
            this.invalid.push({ directory: entry.name, issues: [{ code: "invalid_metadata", messageId: "skills.validation.invalid_metadata" }] });
            return;
        }

        this.packages.set(parsed.skillPackage.reference.id, parsed.skillPackage);
        names.add(normalizeSkillName(parsed.skillPackage.name));
    }


    install(input: { directory: string; files: Readonly<Record<string, string>> }): AssistantSkillPackage {
        return unwrapSkillWrite(this.installResult(input));
    }


    installResult(input: { directory: string; files: Readonly<Record<string, string>> }): SkillWriteResult<AssistantSkillPackage> {
        const root = this.packageFiles.packageRoot(input.directory);
        if (existsSync(root))
            return skillWriteFailure("skill_package_conflict");

        this.refresh();
        const staged = `${root}.staged`;
        this.packageFiles.writeStaged(staged, input.files);
        const parsed = this.loadStagedInstall(staged, input.directory);
        if (!parsed.ok)
            return parsed;

        mkdirSync(dirname(root), { recursive: true });
        renameSync(staged, root);
        this.refresh();

        return success(parsed.value);
    }


    private loadStagedInstall(staged: string, directory: string): SkillWriteResult<AssistantSkillPackage> {
        const parsed = loadSkillPackage({ root: staged, source: this.id, reservedIds: this.reserved().ids, reservedNames: this.reserved().names });
        if (!parsed.ok) {
            rmSync(staged, { recursive: true, force: true });
            return skillWriteFailure(parsed.issues[0]!.code);
        }

        if (parsed.skillPackage.reference.id !== directory) {
            rmSync(staged, { recursive: true, force: true });
            return skillWriteFailure("invalid_metadata");
        }

        if (!this.packageFiles.isAvailable(parsed.skillPackage)) {
            rmSync(staged, { recursive: true, force: true });
            return skillWriteFailure("skill_package_conflict");
        }

        return success(parsed.skillPackage);
    }


    validateInstall(input: { directory: string; files: Readonly<Record<string, string>> }): void {
        unwrapSkillWrite(this.validateInstallResult(input));
    }


    validateInstallResult(input: { directory: string; files: Readonly<Record<string, string>> }): SkillWriteResult<void> {
        const root = this.packageFiles.packageRoot(input.directory);
        if (existsSync(root))
            return skillWriteFailure("skill_package_conflict");

        this.refresh();
        const staged = `${root}.${randomUUID()}.staged`;
        try {
            this.packageFiles.writeStaged(staged, input.files);
            const parsed = loadSkillPackage({ root: staged, source: this.id, reservedIds: this.reserved().ids, reservedNames: this.reserved().names });
            if (!parsed.ok)
                return skillWriteFailure(parsed.issues[0]!.code);

            if (parsed.skillPackage.reference.id !== input.directory)
                return skillWriteFailure("invalid_metadata");

            if (!this.packageFiles.isAvailable(parsed.skillPackage))
                return skillWriteFailure("skill_package_conflict");

            return success(undefined);
        } finally {
            rmSync(staged, { recursive: true, force: true });
        }
    }


    validateReplace(input: { directory: string; files: Readonly<Record<string, string>>; expectedHash: string }): void {
        unwrapSkillWrite(this.validateReplaceResult(input));
    }


    validateReplaceResult(input: { directory: string; files: Readonly<Record<string, string>>; expectedHash: string }): SkillWriteResult<void> {
        this.refresh();
        const current = this.packageFiles.loadByDirectory(input.directory);
        if (!current || current.contentHash !== input.expectedHash)
            return skillWriteFailure("skill_package_conflict");

        const staged = `${this.packageFiles.packageRoot(input.directory)}.${randomUUID()}.staged`;
        try {
            this.packageFiles.writeStaged(staged, input.files);
            const parsed = loadSkillPackage({ root: staged, source: this.id, reservedIds: this.reserved().ids, reservedNames: this.reserved().names });
            const unavailableReplacement = parsed.ok && !this.packageFiles.isAvailable(parsed.skillPackage, current.reference.id);
            if (!parsed.ok || parsed.skillPackage.reference.id !== current.reference.id || unavailableReplacement)
                return skillWriteFailure(parsed.ok ? "invalid_metadata" : parsed.issues[0]!.code);

            return success(undefined);
        } finally {
            rmSync(staged, { recursive: true, force: true });
        }
    }


    replace(input: { directory: string; files: Readonly<Record<string, string>>; expectedHash: string }): AssistantSkillPackage {
        return unwrapSkillWrite(this.replaceResult(input));
    }


    replaceResult(input: { directory: string; files: Readonly<Record<string, string>>; expectedHash: string }): SkillWriteResult<AssistantSkillPackage> {
        const root = this.packageFiles.packageRoot(input.directory);
        this.refresh();
        const current = this.packageFiles.loadByDirectory(input.directory);
        if (!current || current.contentHash !== input.expectedHash)
            return skillWriteFailure("skill_package_conflict");

        const staged = `${root}.staged`;
        this.packageFiles.writeStaged(staged, input.files);
        const parsed = loadSkillPackage({ root: staged, source: this.id, reservedIds: this.reserved().ids, reservedNames: this.reserved().names });
        const unavailableReplacement = parsed.ok && !this.packageFiles.isAvailable(parsed.skillPackage, current.reference.id);
        if (!parsed.ok || parsed.skillPackage.reference.id !== current.reference.id || unavailableReplacement) {
            rmSync(staged, { recursive: true, force: true });
            return skillWriteFailure(parsed.ok ? "invalid_metadata" : parsed.issues[0]!.code);
        }

        renameSync(root, `${root}.previous`);
        renameSync(staged, root);
        rmSync(`${root}.previous`, { recursive: true, force: true });
        this.refresh();

        return success(parsed.skillPackage);
    }


    delete(input: { directory: string; expectedHash: string }): void {
        unwrapSkillWrite(this.deleteResult(input));
    }


    deleteResult(input: { directory: string; expectedHash: string }): SkillWriteResult<void> {
        const current = this.packageFiles.loadByDirectory(input.directory);
        if (!current || current.contentHash !== input.expectedHash)
            return skillWriteFailure("skill_package_conflict");

        rmSync(this.packageFiles.packageRoot(input.directory), { recursive: true, force: false });
        this.refresh();

        return success(undefined);
    }


    recoverPending(directory: string, previousFiles?: Readonly<Record<string, string>>, nextFiles?: Readonly<Record<string, string>>): void {
        const root = this.packageFiles.packageRoot(directory);
        if (existsSync(root)) {
            const current = this.readFiles(directory);
            if (!current || (!this.packageFiles.sameFiles(current, previousFiles) && !this.packageFiles.sameFiles(current, nextFiles)))
                throw new Error("skill_package_conflict");
        }

        rmSync(root, { recursive: true, force: true });
        rmSync(`${root}.staged`, { recursive: true, force: true });
        rmSync(`${root}.previous`, { recursive: true, force: true });
        if (previousFiles)
            this.install({ directory, files: previousFiles });
        else
            this.refresh();
    }


}
