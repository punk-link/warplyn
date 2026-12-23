import type { EditorialCapabilityId } from "./editorial-capability-id.js";
import type { EditorialCapabilityInput } from "./editorial-capability-input.js";
import type { EditorialCapabilityResultKind } from "./editorial-capability-result-kind.js";


export interface EditorialCapabilityDefinition {
    id: EditorialCapabilityId;
    allowedContext: "article";
    selectionCompatible?: boolean;
    input: EditorialCapabilityInput;
    execution: "read" | "artifact" | "action";
    prerequisite?: "style-corpus" | "target-language";
    result: EditorialCapabilityResultKind;
    retry: "never" | "transient-read";
    activity: import("@skladno/shared").AssistantActivityId;
}
