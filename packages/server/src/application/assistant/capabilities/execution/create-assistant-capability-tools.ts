import type { AssistantAgentTool } from "../../agent/assistant-agent-tool.js";
import type { PreparedAssistantRequest } from "../../requests/preparation/prepared-assistant-request.js";
import type { EditorialCapabilityCatalog } from "../catalog/editorial-capability-catalog.js";
import type { EditorialCapabilityDefinition } from "../definitions/editorial-capability-definition.js";
import { EDITORIAL_CAPABILITY } from "../definitions/editorial-capability-id.js";
import { AssistantArtifactExecutor } from "./assistant-artifact-executor.js";
import { createAssistantSelectionReader } from "./assistant-selection-reader.js";
import { ASSISTANT_FIND_CAPABILITIES_DESCRIPTION } from "./assistant-capability-descriptions.js";
import { observeAssistantOutcome } from "../../outcomes/assistant-outcome-observation.js";


export function createAssistantCapabilityTools(
    request: PreparedAssistantRequest,
    capabilities: Pick<EditorialCapabilityCatalog, "getDefinitions" | "discover" | "read">,
    execute: (definition: EditorialCapabilityDefinition, input: Readonly<Record<string, string>>, signal: AbortSignal) => Promise<unknown>,
    authorSkillTools: AssistantAgentTool[],
    authorizeContextAccess: (capability: string, input: Readonly<Record<string, string>>, signal: AbortSignal) => Promise<void>,
): AssistantAgentTool[] {
    const definitions = request.scope.kind === "selection"
        ? capabilities.getDefinitions().filter((definition) => definition.execution === "artifact" && definition.selectionCompatible)
        : capabilities.getDefinitions();
    const artifact = new AssistantArtifactExecutor();
    const tools: AssistantAgentTool[] = definitions.map(
        (definition) => ({
            capability: definition.id,
            description: definition.activity,
            input: definition.input,
            execution: definition.execution,
            execute: (input, signal) => {
                const scopedInput = definition.id === EDITORIAL_CAPABILITY.TRANSLATE && request.targetLanguage
                    ? { ...input, targetLanguage: request.targetLanguage }
                    : input;
                const run = () => execute(definition, scopedInput, signal);
                return definition.execution === "artifact" ? artifact.execute(definition.id, scopedInput, run) : run();
            },
        })
    );

    tools.push(
        {
            capability: "find_capabilities",
            description: ASSISTANT_FIND_CAPABILITIES_DESCRIPTION,
            input: "capability-query",
            execute: async (input) => {
                const results = capabilities.discover(input.query ?? "", request.scope.kind);
                if (!results.some((result) => result.capability || result.destination))
                    observeAssistantOutcome(request.execution.observeOutcome, "discovery_miss");

                return results;
            },
        }
    );

    tools.push(
        ...authorSkillTools.map(
            (tool) => ({
                ...tool,
                execute: async (input: Readonly<Record<string, string>>, signal: AbortSignal) => {
                    await authorizeContextAccess(tool.capability, input, signal);
                    return tool.execute(input, signal);
                },
            })
        )
    );

    tools.push(
        ...createAssistantSelectionReader(
            request,
            async (signal) => {
                await authorizeContextAccess("read_selection", {}, signal);
                capabilities.read(
                    {
                        capability: EDITORIAL_CAPABILITY.INSPECT_ARTICLE,
                        context: { articleId: request.articleId, baseRevisionId: request.scope.baseRevisionId },
                    }
                );
            }
        )
    );

    return tools;
}
