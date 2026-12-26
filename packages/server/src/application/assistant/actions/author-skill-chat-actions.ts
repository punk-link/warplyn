import { APPLICATION_ERROR, type AssistantAuthorizedAction } from "@skladno/shared";

import { failure, success, type ApplicationResult } from "../../errors/application-result.js";
import { applicationFailureError, unwrapApplicationResult } from "../../errors/unwrap-application-result.js";
import type { AuthorSkillChatTool } from "./ports/author-skill-chat-tool.js";
import type { AuthorSkillIntentAuthorizer } from "./ports/author-skill-intent-authorizer.js";
import type { PreparedAssistantRequest } from "../requests/preparation/prepared-assistant-request.js";
import type { AuthorSkillChange } from "../../skills/contracts/index.js";
import type { CommittedAuthorSkillChange } from "../../skills/contracts/index.js";
import type { AuthorSkillManagement } from "../../skills/contracts/index.js";
import type { SkillWriteResult } from "../../skills/contracts/index.js";


function skillWriteError(error: unknown): never {
    throw applicationFailureError(mapSkillWriteFailure(error));
}


function mapSkillWriteFailure(error: unknown): Extract<ApplicationResult<never>, { ok: false }> {
    if (!(error instanceof Error))
        throw error;

    const codes: Record<string, (typeof APPLICATION_ERROR)[keyof typeof APPLICATION_ERROR]> = {
        invalid_frontmatter: APPLICATION_ERROR.SKILL_INVALID_FRONTMATTER,
        invalid_metadata: APPLICATION_ERROR.SKILL_INVALID_METADATA,
        invalid_instructions: APPLICATION_ERROR.SKILL_INVALID_INSTRUCTIONS,
        invalid_reference: APPLICATION_ERROR.SKILL_INVALID_REFERENCE,
        unsafe_package: APPLICATION_ERROR.SKILL_UNSAFE_PACKAGE,
        package_too_large: APPLICATION_ERROR.SKILL_PACKAGE_TOO_LARGE,
        skill_package_conflict: APPLICATION_ERROR.SKILL_PACKAGE_CONFLICT,
        skill_recovery_required: APPLICATION_ERROR.SKILL_RECOVERY_REQUIRED,
        skill_revision_conflict: APPLICATION_ERROR.SKILL_PACKAGE_CONFLICT,
        skill_revision_not_found: APPLICATION_ERROR.SKILL_REVISION_NOT_FOUND,
    };

    const code = codes[error.message];
    if (!code)
        throw error;

    const conflict = code === APPLICATION_ERROR.SKILL_PACKAGE_CONFLICT || code === APPLICATION_ERROR.SKILL_RECOVERY_REQUIRED;

    return failure(code, conflict ? "conflict" : "invalid");
}


export class AuthorSkillChatActions {
    constructor(
        private readonly skills: AuthorSkillManagement,
        private readonly authorize: AuthorSkillIntentAuthorizer,
    ) {}


    tools(request: PreparedAssistantRequest): AuthorSkillChatTool[] {
        return [...this.createReadTools(), ...this.createWriteTools(request)];
    }


    private createReadTools(): AuthorSkillChatTool[] {
        return [
            {
                capability: "get_author_skill",
                description: "Read an installed Author Skill and its current content hash before changing it.",
                input: "author-skill-id",
                execute: async (input) => this.skills.readCurrent(input.skillId ?? "") ?? { missing: true },
            },
            {
                capability: "list_author_skill_revisions",
                description: "List immutable Revisions for an Author Skill, including a deleted Skill.",
                input: "author-skill-id",
                execute: async (input) => this.skills.listRevisions(input.skillId ?? ""),
            },
            {
                capability: "read_author_skill_revision",
                description: "Read one immutable Author Skill Revision.",
                input: "author-skill-revision",
                execute: async (input) => this.skills.readRevision(input.skillId ?? "", input.revisionId ?? "") ?? { missing: true },
            }
        ];
    }


    private createWriteTools(request: PreparedAssistantRequest): AuthorSkillChatTool[] {
        return [
            {
                capability: "create_author_skill",
                description: "Save a validated local Author Skill Markdown package.",
                input: "author-skill",
                execute: (input, signal) =>
                    this.stage(request, { kind: "create", skillId: input.skillId ?? "", skillMarkdown: input.skillMarkdown ?? "" }, signal),
            },
            {
                capability: "update_author_skill",
                description: "Replace an installed Author Skill after reading its current hash. Appends a Skill Revision.",
                input: "author-skill-write",
                execute: (input, signal) =>
                    this.stage(
                        request,
                        {
                            kind: "update",
                            skillId: input.skillId ?? "",
                            skillMarkdown: input.skillMarkdown ?? "",
                            expectedHash: input.expectedHash ?? "",
                        },
                        signal,
                    ),
            },
            {
                capability: "restore_author_skill",
                description: "Restore an explicitly selected Skill Revision. Use an empty expected hash only when the Skill is deleted.",
                input: "author-skill-restore",
                execute: (input, signal) =>
                    this.stage(
                        request,
                        {
                            kind: "restore",
                            skillId: input.skillId ?? "",
                            revisionId: input.revisionId ?? "",
                            expectedHash: input.expectedHash ?? "",
                        },
                        signal,
                    ),
            },
            {
                capability: "delete_author_skill",
                description: "Remove an installed Author Skill from discovery while retaining its Revision history.",
                input: "author-skill-delete",
                execute: (input, signal) =>
                    this.stage(request, { kind: "delete", skillId: input.skillId ?? "", expectedHash: input.expectedHash ?? "" }, signal),
            }
        ];
    }


    commit(request: PreparedAssistantRequest): CommittedAuthorSkillChange | undefined {
        const change = request.execution.pendingSkillChange;
        if (!change)
            return undefined;

        let committed: CommittedAuthorSkillChange;
        try {
            committed = this.skills.commitChange(change, request.requestId);
        } catch (error) {
            skillWriteError(error);
        }

        request.execution.pendingSkillChange = undefined;

        return committed;
    }


    rollback(change: CommittedAuthorSkillChange): void {
        this.skills.rollbackChange(change);
    }


    private async stage(
        request: PreparedAssistantRequest,
        change: AuthorSkillChange,
        signal: AbortSignal,
    ): Promise<{ skillId: string; status: "pending" }> {
        return unwrapApplicationResult(await this.stageSkillChange(request, change, signal));
    }


    private async stageSkillChange(
        request: PreparedAssistantRequest,
        change: AuthorSkillChange,
        signal: AbortSignal,
    ): Promise<ApplicationResult<{ skillId: string; status: "pending" }>> {
        let input: Readonly<Record<string, string>> = {};
        if (change.kind === "restore")
            input = { skillId: change.skillId, revisionId: change.revisionId };
        else if (change.kind !== "create")
            input = { skillId: change.skillId };

        if (!(await this.authorize(request.authorMessage, this.actionFor(change), input, signal)))
            return failure(APPLICATION_ERROR.INVALID_REQUEST);

        signal.throwIfAborted();
        if (request.execution.pendingSkillChange)
            return failure(APPLICATION_ERROR.INVALID_REQUEST);

        let validation: SkillWriteResult<void>;
        try {
            validation = this.skills.validateChangeResult(change);
        } catch (error) {
            return mapSkillWriteFailure(error);
        }

        if (!validation.ok)
            return mapSkillWriteFailure(new Error(validation.issue));

        request.execution.pendingSkillChange = change;

        return success({ skillId: change.skillId, status: "pending" });
    }


    private actionFor(change: AuthorSkillChange): AssistantAuthorizedAction {
        switch (change.kind) {
            case "create":
                return "create_author_skill";
            case "update":
                return "update_author_skill";
            case "restore":
                return "restore_author_skill";
            case "delete":
                return "delete_author_skill";
        }
    }
}
