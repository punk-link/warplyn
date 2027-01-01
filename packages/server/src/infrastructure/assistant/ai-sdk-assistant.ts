import { renderAssistantToolDescription } from "./assistant-tool-description.js";
import { renderAssistantGuidance } from "./render-assistant-guidance.js";
import { tool, type ModelMessage, type ToolSet } from "ai";
import { z } from "zod";
import { editorialCapabilitySchemas } from "../../application/capabilities/contracts/editorial-capability-schemas.js";

import { EDITORIAL_CAPABILITY } from "../../application/assistant/capabilities/definitions/editorial-capability-id.js";
import type { AssistantAgentRequest } from "../../application/assistant/agent/requests/assistant-agent-request.js";
import { getBoundedArticleContext } from "../model-execution/budgets/bounded-model-context.js";
import { formatSelectionContext } from "../../application/capabilities/contracts/selection-context.js";
import { AssistantInstructionSource } from "../instructions/assistant-instruction-source.js";
import { skillAuthoringLimits } from "../../application/skills/contracts/index.js";

type AssistantToolExecutor = (capability: string, input: Readonly<Record<string, string>>) => Promise<unknown>;
type AssistantTool = AssistantAgentRequest["tools"][number];


function createAssistantTool(input: AssistantTool, execute: AssistantToolExecutor) {
    const candidate = { ...input, description: renderAssistantToolDescription(input.capability, input.description) };
    if (candidate.input in editorialCapabilitySchemas)
        return createEditorialTool(candidate, execute);

    switch (candidate.input) {
        case "capability-query":
            return createCapabilitySearchTool(candidate, execute);
        case "author-skill":
            return createSkillCreationTool(candidate, execute);
        case "author-skill-id":
            return createSkillLookupTool(candidate, execute);
        case "author-skill-write":
            return createSkillWriteTool(candidate, execute);
        case "author-skill-restore":
            return createSkillRestoreTool(candidate, execute);
        case "author-skill-delete":
            return createSkillDeleteTool(candidate, execute);
        case "author-skill-revision":
            return createSkillRevisionTool(candidate, execute);
        case "none":
            return createNoInputTool(candidate, execute);
        default: {
            throw new Error("Unregistered Assistant tool input.");
        }
    }
}


export function createAssistantTools(
    request: AssistantAgentRequest,
    execute: AssistantToolExecutor,
    onSkillLoaded?: (capabilities: readonly string[]) => void
): ToolSet {
    return {
        ...Object.fromEntries(request.tools.map((candidate) => [candidate.capability, createAssistantTool(candidate, execute)])),
        load_skill: tool(
            {
                description: new AssistantInstructionSource().render("assistant.tool.load-skill", {}).text,
                inputSchema: z.object({ id: z.string().min(1) }),
                execute: ({ id }) => {
                    const skill = request.skills.find((candidate) => candidate.id === id);
                    if (!skill)
                        return new AssistantInstructionSource().render("assistant.unknown-skill", {}).text;

                    onSkillLoaded?.(skill.capabilities ?? []);
                    request.onSkillLoaded?.(id);

                    return renderAssistantGuidance(skill.instructions);
                },
            }
        ),
    };
}


export function getAssistantStepOptions(
    stepNumber: number,
    activeCapabilities?: readonly string[],
    hasSelection = false,
): { activeTools: string[]; toolChoice?: { type: "tool"; toolName: string } } {
    const activeTools = createAssistantActiveTools(activeCapabilities, hasSelection);
    if (activeCapabilities?.includes("create_author_skill"))
        return { activeTools };

    const authorSkillProposal = isAuthorSkillProposal(activeCapabilities);
    const requiredCapability = getRequiredAssistantCapability(stepNumber, activeCapabilities, authorSkillProposal);

    return shouldRequireAssistantTool(stepNumber, authorSkillProposal, requiredCapability)
        ? { activeTools, toolChoice: { type: "tool", toolName: requiredCapability } }
        : { activeTools };
}


function createAssistantActiveTools(activeCapabilities: readonly string[] | undefined, hasSelection: boolean): string[] {
    const tools = activeCapabilities ? [...activeCapabilities, "find_capabilities", "load_skill"] : ["find_capabilities", "load_skill"];
    if (hasSelection)
        tools.push("read_selection");

    return tools;
}


function isAuthorSkillProposal(activeCapabilities: readonly string[] | undefined): boolean {
    return activeCapabilities?.[0] === EDITORIAL_CAPABILITY.INSPECT_ARTICLE &&
        activeCapabilities[1] === EDITORIAL_CAPABILITY.GENERATE_PROPOSAL;
}


function getRequiredAssistantCapability(
    stepNumber: number,
    activeCapabilities: readonly string[] | undefined,
    authorSkillProposal: boolean,
): string | undefined {
    if (stepNumber === 1 && authorSkillProposal)
        return EDITORIAL_CAPABILITY.GENERATE_PROPOSAL;

    return activeCapabilities?.find((capability) => capability !== "create_author_skill");
}


function shouldRequireAssistantTool(stepNumber: number, authorSkillProposal: boolean, capability: string | undefined): capability is string {
    return Boolean(capability && (stepNumber === 0 || (stepNumber === 1 && authorSkillProposal)));
}


export function createAssistantConversationPrompt(
    request: Pick<AssistantAgentRequest, "article" | "selectionContext" | "history" | "message" | "scope"> &
        Partial<Pick<AssistantAgentRequest, "tools">>,
    instructionSource = new AssistantInstructionSource(),
): ModelMessage[] {
    const context = request.article
        ? instructionSource.render(
            request.scope === "selection" ? "assistant.selected-context" : "assistant.article-context",
            { article: getBoundedArticleContext(request.article) }
        ).text +
        formatSelectionContext(request.selectionContext)
        : getUnreadAssistantContext(request, instructionSource);

    return [
        ...request.history.map((turn): ModelMessage => ({ role: turn.role === "author" ? "user" : "assistant", content: turn.content })),
        {
            role: "user",
            content: instructionSource.render("assistant.request", { message: request.message, context }).text,
        },
    ];
}


function getUnreadAssistantContext(
    request: Pick<AssistantAgentRequest, "scope"> & Partial<Pick<AssistantAgentRequest, "tools">>,
    instructionSource: AssistantInstructionSource,
): string {
    if (request.scope === "selection")
        return instructionSource.renderComposition({ name: "chatContext", kind: "selection" }).text;

    if (request.tools?.some((candidate) => candidate.capability === EDITORIAL_CAPABILITY.INSPECT_ARTICLE))
        return instructionSource.renderComposition({ name: "chatContext", kind: "article-unread" }).text;

    return instructionSource.renderComposition({ name: "chatContext", kind: "no-article" }).text;
}


function createEditorialTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    const inputSchema: z.ZodType<Readonly<Record<string, string>>> =
        editorialCapabilitySchemas[candidate.input as keyof typeof editorialCapabilitySchemas];
    const description = candidate.description;
    return tool(
        {
            description,
            inputSchema,
            execute: (input) => execute(candidate.capability, input),
        }
    );
}


function createCapabilitySearchTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object({ query: z.string().min(1) }),
            execute: ({ query }) => execute(candidate.capability, { query })
        }
    );
}


function createSkillCreationTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object(
                {
                    skillId: z.string().min(skillAuthoringLimits.minIdLength).max(skillAuthoringLimits.maxIdLength),
                    skillMarkdown: z.string().min(1).max(skillAuthoringLimits.maxMarkdownCodeUnits),
                }
            ),
            execute: ({ skillId, skillMarkdown }) => execute(candidate.capability, { skillId, skillMarkdown })
        }
    );
}


function createSkillLookupTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object({ skillId: z.string().min(skillAuthoringLimits.minIdLength).max(skillAuthoringLimits.maxIdLength) }),
            execute: ({ skillId }) => execute(candidate.capability, { skillId })
        }
    );
}


function createSkillWriteTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object(
                {
                    skillId: z.string().min(skillAuthoringLimits.minIdLength).max(skillAuthoringLimits.maxIdLength),
                    expectedHash: z.string().length(64),
                    skillMarkdown: z.string().min(1).max(skillAuthoringLimits.maxMarkdownCodeUnits)
                }
            ),

            execute: ({ skillId, expectedHash, skillMarkdown }) => execute(candidate.capability, { skillId, expectedHash, skillMarkdown })
        }
    );
}


function createSkillRestoreTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object(
                {
                    skillId: z.string().min(skillAuthoringLimits.minIdLength).max(skillAuthoringLimits.maxIdLength),
                    revisionId: z.uuid(),
                    expectedHash: z.union(
                        [z.string().length(64), z.literal("")]
                    )
                }
            ),

            execute: ({ skillId, revisionId, expectedHash }) => execute(candidate.capability, { skillId, revisionId, expectedHash })
        }
    );
}


function createSkillDeleteTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object(
                {
                    skillId: z.string().min(skillAuthoringLimits.minIdLength).max(skillAuthoringLimits.maxIdLength),
                    expectedHash: z.string().length(64),
                }
            ),
            execute: ({ skillId, expectedHash }) => execute(candidate.capability, { skillId, expectedHash })
        }
    );
}


function createSkillRevisionTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object(
                {
                    skillId: z.string().min(skillAuthoringLimits.minIdLength).max(skillAuthoringLimits.maxIdLength),
                    revisionId: z.uuid(),
                }
            ),
            execute: ({ skillId, revisionId }) => execute(candidate.capability, { skillId, revisionId })
        }
    );
}


function createNoInputTool(candidate: AssistantTool, execute: AssistantToolExecutor) {
    return tool(
        {
            description: candidate.description,
            inputSchema: z.object({}),
            execute: () => execute(candidate.capability, {})
        }
    );
}
