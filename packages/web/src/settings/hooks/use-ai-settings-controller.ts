import type { AiSettingsControllerInput } from "../state/ai/contracts/ai-settings-controller-input.js";
import { useAiModelCatalog } from "../state/ai/hooks/use-ai-model-catalog.js";
import { useAssistantSkillCatalog } from "../state/ai/hooks/use-assistant-skill-catalog.js";
import { useConnectionCreation } from "../state/ai/hooks/use-connection-creation.js";
import { useConnectionManagement } from "../state/ai/hooks/use-connection-management.js";


export function useAiSettingsController(input: AiSettingsControllerInput) {
    const catalog = useAiModelCatalog(input);
    const skills = useAssistantSkillCatalog(input);
    const creation = useConnectionCreation(input);
    const connections = useConnectionManagement(input, catalog.clear);

    return { catalog, skills, creation, connections };
}
