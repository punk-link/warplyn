import type { AssistantAuthorizedAction, AssistantEditMode, EditorialOperation, FactCheck } from "@skladno/shared";

import type { AssistantAgentEvent } from "../../agent/events/assistant-agent-event.js";
import type { AssistantAgent } from "../../agent/ports/assistant-agent.js";
import type { ActionCapability } from "../../capabilities/definitions/action-capability.js";
import type { AuthorSkillChange } from "../../../skills/contracts/index.js";
import type { ReplayedAssistantRequest } from "../replayed-assistant-request.js";
import type { AssistantSkillPackage } from "../../../skills/contracts/index.js";


export interface PreparedAssistantRequest extends ReplayedAssistantRequest {
    articleId: string;
    article: {
        content: string;
        title: string;
        editorNotes?: import("@skladno/shared").EditorNote[];
        publishingCharacterLimit?: number;
        styleContext?: { profile: import("@skladno/shared").StyleProfile; articleRules: string };
    };
    editMode?: AssistantEditMode;
    editIntentAuthorized?: boolean;
    directEditAuthorized?: boolean;
    editCandidateAuthorized?: boolean;
    resolvedSkillId?: string;
    resolvedSkill?: AssistantSkillPackage;
    loadedSkills?: AssistantSkillPackage[];
    execution: {
        observeOutcome?: import("../../outcomes/assistant-outcome-observation.js").AssistantOutcomeObserver;
        operation?: EditorialOperation;
        streamGeneration?: (request: PreparedAssistantRequest, signal: AbortSignal) => AsyncIterable<AssistantAgentEvent>;
        agent: AssistantAgent;
        usesCapabilityLoop: boolean;
        completedCapability?: string;
        partialFactCheck?: FactCheck;
        skipFactCheckClaim?: (claim: string) => boolean;
        capabilityActivities: import("@skladno/shared").AssistantCapabilityActivity[];
        pendingActions: { capability: ActionCapability; input: Readonly<Record<string, string>> }[];
        pendingSkillChange?: AuthorSkillChange;
        authorizedActions: readonly AssistantAuthorizedAction[];
    };
}
