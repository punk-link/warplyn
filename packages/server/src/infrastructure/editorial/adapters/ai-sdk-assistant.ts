import { tool, type ModelMessage, type ToolSet } from "ai";
import { z } from "zod";

import { EDITORIAL_CAPABILITY } from "../../../application/assistant/capabilities/editorial-capability-id.js";
import type { EditorialAssistantRequest } from "../../../application/editorial/engine/editorial-assistant-request.js";
import { getBoundedArticleContext } from "../models/editorial-context.js";
import { formatSelectionContext } from "../../../application/editorial/selection-context.js";

type AssistantToolExecutor = (capability: string, input: Readonly<Record<string, string>>) => Promise<unknown>;
type AssistantTool = EditorialAssistantRequest["tools"][number];


function createAssistantTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    switch (candidate.input) {
        case "alternative-kind":
            return tool({
                description: "Generate three alternative titles, opening paragraphs, or closing discussion prompts for the current Article. " +
                    "Use for explicit requests for alternatives. Chat presents choices for explicit Author approval; never apply or rename automatically.",
                inputSchema: z.object({ type: z.enum(["title", "opening", "discussion"]) }),
                execute: ({ type }) => execute(candidate.capability, { type }),
            });
        case "proposal-operation":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ operation: z.enum(["thesis_to_narrative", "flow_revision"]) }),
                execute: ({ operation }) => execute(candidate.capability, { operation })
            });
        case "target-language":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ targetLanguage: z.string().min(1) }),
                execute: ({ targetLanguage }) => execute(candidate.capability, { targetLanguage })
            });
        case "title":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ title: z.string().min(1) }),
                execute: ({ title }) => execute(candidate.capability, { title })
            });
        case "language":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ language: z.string().min(1) }),
                execute: ({ language }) => execute(candidate.capability, { language })
            });
        case "publishing-profile":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ profileId: z.string().min(1) }),
                execute: ({ profileId }) => execute(candidate.capability, { profileId })
            });
        case "style-rules":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ rules: z.string() }),
                execute: ({ rules }) => execute(candidate.capability, { rules })
            });
        case "artifact-id":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ artifactId: z.string().min(1) }),
                execute: ({ artifactId }) => execute(candidate.capability, { artifactId })
            });
        case "finding-ids":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ findingIds: z.string().min(1) }),
                execute: ({ findingIds }) => execute(candidate.capability, { findingIds })
            });
        case "capability-query":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ query: z.string().min(1) }),
                execute: ({ query }) => execute(candidate.capability, { query })
            });
        case "author-skill":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ skillId: z.string().min(3).max(64), skillMarkdown: z.string().min(1).max(96 * 1024) }),
                execute: ({ skillId, skillMarkdown }) => execute(candidate.capability, { skillId, skillMarkdown })
            });
        case "author-skill-id":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ skillId: z.string().min(3).max(64) }),
                execute: ({ skillId }) => execute(candidate.capability, { skillId })
            });
        case "author-skill-write":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ skillId: z.string().min(3).max(64), expectedHash: z.string().length(64), skillMarkdown: z.string().min(1).max(96 * 1024) }),
                execute: ({ skillId, expectedHash, skillMarkdown }) => execute(candidate.capability, { skillId, expectedHash, skillMarkdown })
            });
        case "author-skill-restore":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ skillId: z.string().min(3).max(64), revisionId: z.uuid(), expectedHash: z.union([z.string().length(64), z.literal("")]) }),
                execute: ({ skillId, revisionId, expectedHash }) => execute(candidate.capability, { skillId, revisionId, expectedHash })
            });
        case "author-skill-delete":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ skillId: z.string().min(3).max(64), expectedHash: z.string().length(64) }),
                execute: ({ skillId, expectedHash }) => execute(candidate.capability, { skillId, expectedHash })
            });
        case "author-skill-revision":
            return tool({
                description: candidate.description,
                inputSchema: z.object({ skillId: z.string().min(3).max(64), revisionId: z.uuid() }),
                execute: ({ skillId, revisionId }) => execute(candidate.capability, { skillId, revisionId })
            });
        case "none":
            return tool({
                description: candidate.description,
                inputSchema: z.object({}),
                execute: () => execute(candidate.capability, {})
            });
        default: {
            const _exhaustive: never = candidate.input;
            return _exhaustive;
        }
    }
}


export function createAssistantTools(request: EditorialAssistantRequest, execute: AssistantToolExecutor, onSkillLoaded?: (capabilities: readonly string[]) => void): ToolSet {
    return {
        ...Object.fromEntries(request.tools.map((candidate) => [candidate.capability, createAssistantTool(candidate, execute)])),
        load_skill: tool({
            description: "Load the full instructions for one relevant Warplyn Skill.",
            inputSchema: z.object({ id: z.string().min(1) }),
            execute: ({ id }) => {
                const skill = request.skills.find((candidate) => candidate.id === id);
                if (!skill)
                    return "Unknown Skill.";

                onSkillLoaded?.(skill.capabilities ?? []);
                request.onSkillLoaded?.(id);
                return skill.instructions;
            },
        }),
    };
}


export function getAssistantStepOptions(
    stepNumber: number, activeCapabilities?: readonly string[], hasSelection = false,
): { activeTools: string[]; toolChoice?: { type: "tool"; toolName: string } } {
    const activeTools = activeCapabilities ? [...activeCapabilities, "find_capabilities", "load_skill"] : ["find_capabilities", "load_skill"];
    if (hasSelection)
        activeTools.push("read_selection");

    if (activeCapabilities?.includes("create_author_skill"))
        return { activeTools };

    const authorSkillProposal = activeCapabilities?.[0] === EDITORIAL_CAPABILITY.INSPECT_ARTICLE && activeCapabilities[1] === EDITORIAL_CAPABILITY.GENERATE_PROPOSAL;
    const requiredCapability = stepNumber === 1 && authorSkillProposal
        ? EDITORIAL_CAPABILITY.GENERATE_PROPOSAL
        : activeCapabilities?.find((capability) => capability !== "create_author_skill");

    return (stepNumber === 0 || (stepNumber === 1 && authorSkillProposal)) && requiredCapability
        ? { activeTools, toolChoice: { type: "tool", toolName: requiredCapability } }
        : { activeTools };
}


export function createAssistantConversationPrompt(
    request: Pick<EditorialAssistantRequest, "article" | "selectionContext" | "history" | "message" | "scope"> &
        Partial<Pick<EditorialAssistantRequest, "tools">>,
): ModelMessage[] {
    const context = request.article
        ? `${request.scope === "selection" ? "Selected Article context" : "Current Article context"}:\n${getBoundedArticleContext(request.article)}` +
            formatSelectionContext(request.selectionContext)
        : getUnreadAssistantContext(request);

    return [
        ...request.history.map((turn): ModelMessage => ({ role: turn.role === "author" ? "user" : "assistant", content: turn.content })),
        {
            role: "user",
            content: `Author request:\n${request.message}\n\n${context}`,
        },
    ];
}


function getUnreadAssistantContext(request: Pick<EditorialAssistantRequest, "scope"> & Partial<Pick<EditorialAssistantRequest, "tools">>): string {
    if (request.scope === "selection")
        return "An Article selection is available through read_selection. For a question about this writing, read it before answering.";

    if (request.tools?.some((candidate) => candidate.capability === EDITORIAL_CAPABILITY.INSPECT_ARTICLE))
        return "The current Article is available through inspect_article after capability discovery; its text has not been read yet. " +
            "This is context availability metadata, not a request to read the Article. " +
            "Use the read tool only for an Article-dependent request. For questions answered by the supplied conversation history, " +
            "general advice, or chat formatting, answer directly without reading or discovery.";

    return "No Article context was provided for this request.";
}
