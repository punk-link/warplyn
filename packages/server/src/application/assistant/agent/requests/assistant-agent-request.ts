import { AssistantAgentTool } from "../assistant-agent-tool.js";


export interface AssistantAgentRequest {
    message: string;
    interfaceLocale?: string;
    article: string;
    selectionContext?: import("../assistant-selection-context.js").AssistantSelectionContext;
    scope: "article" | "selection";
    instructions: readonly string[];
    history: readonly { role: "author" | "assistant"; content: string }[];
    skills: readonly { id: string; name: string; description: string; instructions: string; capabilities?: readonly string[] }[];
    tools: readonly AssistantAgentTool[];
    initialActiveCapabilities?: readonly string[];
    onSkillLoaded?: (id: string) => void;
    observeOutcome?: import("../../outcomes/assistant-outcome-observation.js").AssistantOutcomeObserver;
}
