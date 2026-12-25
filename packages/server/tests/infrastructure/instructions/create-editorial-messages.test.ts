import assert from "node:assert/strict";
import test from "node:test";
import { BUILT_IN_SKILL, EDITORIAL_OPERATION } from "@skladno/shared";
import { createEditorialMessages } from "../../../src/infrastructure/instructions/create-editorial-messages.js";
import { createEditorialMessages as createResolvedMessages } from "../../../src/application/editorial/contracts/prompt.js";
import { AssistantSkillCatalog, createSkillGuidance } from "../../../src/application/skills/contracts/index.js";
import { builtInSkillSource } from "../../../src/infrastructure/skills/built-in/built-in-skill-source.js";
import { AssistantInstructionSource } from "../../../src/infrastructure/instructions/assistant-instruction-source.js";

const input = { operation: EDITORIAL_OPERATION.FLOW_REVISION, article: "Synthetic text.", authorContext: "" };
const instructionSource = new AssistantInstructionSource();

test(
    "Workspace defaults and explicit chat guidance produce identical Editorial messages",
    () => {
        const catalog = new AssistantSkillCatalog([builtInSkillSource]);
        const summary = catalog.discover().find((skill) => skill.reference.id === BUILT_IN_SKILL.FLOW_AND_CLARITY)!;
        const [primary] = catalog.load([summary.reference]);
        const skill = createSkillGuidance(primary);
        assert.deepEqual(
            createEditorialMessages(input, builtInSkillSource, instructionSource),
            createResolvedMessages({ ...input, skill }, instructionSource),
        );
    }
);

test(
    "resolved primary and complementary guidance bypass catalog lookup and retain primary execution",
    () => {
        const catalog = new AssistantSkillCatalog([builtInSkillSource]);
        const references = catalog.discover().filter(
            (skill) =>
                [BUILT_IN_SKILL.FLOW_AND_CLARITY, BUILT_IN_SKILL.TRANSLATION].some((id) => id === skill.reference.id)
        );
        const loaded = catalog.load(references.map((skill) => skill.reference));
        const primary = loaded.find((skill) => skill.reference.id === BUILT_IN_SKILL.FLOW_AND_CLARITY)!;
        const skill = createSkillGuidance(primary, loaded)!;
        assert.deepEqual(skill.execution, primary.execution);
        for (const entry of loaded)
            assert.ok(skill.instructions.includes(entry.instructions));

        const inaccessible = {
            id: "unavailable",
            summaries: () => {
                throw new Error("Resolved guidance must not rediscover packages");
            },
            load: () => {
                throw new Error("Resolved guidance must not reload packages");
            },
        };
        assert.deepEqual(
            createEditorialMessages({ ...input, skill }, inaccessible, instructionSource),
            createResolvedMessages({ ...input, skill }, instructionSource),
        );
    }
);
