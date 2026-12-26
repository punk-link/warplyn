import type { AiSettingsControllerInput } from "./state/ai/ai-settings-controller-input.js";
import { useAiModelCatalog } from "./state/ai/use-ai-model-catalog.js";
import { useAssistantSkillCatalog } from "./state/ai/use-assistant-skill-catalog.js";
import { useConnectionCreation } from "./state/ai/use-connection-creation.js";
import { useConnectionManagement } from "./state/ai/use-connection-management.js";


export function useAiSettingsController(input: AiSettingsControllerInput) {
    const catalog = useAiModelCatalog(input);
    const skills = useAssistantSkillCatalog(input);
    const creation = useConnectionCreation(input);
    const connections = useConnectionManagement(input, catalog.clear);

    return { catalog, skills, creation, connections };
}
