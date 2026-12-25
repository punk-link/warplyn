import { EDITORIAL_OPERATION } from "@skladno/shared";
import { EDITORIAL_CAPABILITY } from "./editorial-capability-id.js";
import { editorialCapabilitySchemas } from "../../../capabilities/contracts/editorial-capability-schemas.js";
import type { EditorialCapabilityId } from "./editorial-capability-id.js";
import { editorialCapabilityDefinitions as definitions, editorialOperationClassifications, transportEvaluations } from "./editorial-capability-registry.js";


export function isValidatedEditorialCapabilityCall(capability: string, input: Readonly<Record<string, string>>): capability is EditorialCapabilityId {
    const definition = definitions.find((candidate) => candidate.id === capability);
    if (!definition)
        return false;

    return editorialCapabilitySchemas[definition.input].safeParse(input).success;
}


export function validateEditorialCapabilityCoverage(): void {
    const operations = new Set<string>();
    const capabilities = new Set<EditorialCapabilityId>();
    validateOperationClassifications(operations, capabilities);
    validateCapabilityClassifications(capabilities);
    validateTransportEvaluations(operations);
}


function validateOperationClassifications(operations: Set<string>, capabilities: Set<EditorialCapabilityId>) {
    for (const entry of editorialOperationClassifications) {
        if (operations.has(entry.id))
            throw new Error(`Duplicate Editorial operation classification: ${entry.id}`);

        operations.add(entry.id);
        if (entry.capability) {
            if (capabilities.has(entry.capability))
                throw new Error(`Capability has more than one Editorial operation: ${entry.capability}`);

            capabilities.add(entry.capability);
        }
    }
}


function validateCapabilityClassifications(capabilities: Set<EditorialCapabilityId>) {
    const registered = new Set<EditorialCapabilityId>();
    for (const definition of definitions) {
        registerCapabilityDefinition(registered, capabilities, definition.id);
    }

    for (const capability of Object.values(EDITORIAL_CAPABILITY))
        requireCapabilityDefinition(registered, capability);

    for (const capability of capabilities)
        requireClassifiedCapabilityDefinition(registered, capability);
}


function registerCapabilityDefinition(
    registered: Set<EditorialCapabilityId>,
    capabilities: Set<EditorialCapabilityId>,
    capability: EditorialCapabilityId,
): void {
    if (registered.has(capability))
        throw new Error(`Duplicate capability definition: ${capability}`);

    registered.add(capability);
    if (!capabilities.has(capability))
        throw new Error(`Capability has no Editorial operation classification: ${capability}`);
}


function requireCapabilityDefinition(registered: Set<EditorialCapabilityId>, capability: EditorialCapabilityId): void {
    if (!registered.has(capability))
        throw new Error(`Capability has no definition: ${capability}`);
}


function requireClassifiedCapabilityDefinition(registered: Set<EditorialCapabilityId>, capability: EditorialCapabilityId): void {
    if (!registered.has(capability))
        throw new Error(`Classification references an unknown capability: ${capability}`);
}


function validateTransportEvaluations(operations: Set<string>) {
    for (const evaluation of transportEvaluations) {
        if (!evaluation.operation && !evaluation.outsideAssistantAuthority)
            throw new Error("Transport evaluation needs an operation or outside-authority reason.");

        if (evaluation.operation && !operations.has(evaluation.operation))
            throw new Error(`Transport maps to an unknown Editorial operation: ${evaluation.operation}`);
    }
}


export function getCapabilityForEditorialOperation(operation: import("@skladno/shared").EditorialOperation): Extract<EditorialCapabilityId,
    "generate_proposal" | "fact_check" | "style_review" | "translate"> {
    switch (operation) {
        case EDITORIAL_OPERATION.FACT_CHECK:
            return EDITORIAL_CAPABILITY.FACT_CHECK;
        case EDITORIAL_OPERATION.STYLE_REVIEW:
            return EDITORIAL_CAPABILITY.STYLE_REVIEW;
        case EDITORIAL_OPERATION.TRANSLATION:
            return EDITORIAL_CAPABILITY.TRANSLATE;
        default:
            return EDITORIAL_CAPABILITY.GENERATE_PROPOSAL;
    }
}


export function getActivityForEditorialOperation(operation: import("@skladno/shared").EditorialOperation): import("@skladno/shared").AssistantActivityId {
    return definitions.find((definition) => definition.id === getCapabilityForEditorialOperation(operation))?.activity ?? "editorial";
}
