export interface AuthorSkillChatTool {
    capability: string;
    description: string;
    input: "author-skill-id" | "author-skill-revision" | "author-skill"
        | "author-skill-write" | "author-skill-restore" | "author-skill-delete";
    execute(input: Readonly<Record<string, string>>, signal: AbortSignal): Promise<unknown>;
}
