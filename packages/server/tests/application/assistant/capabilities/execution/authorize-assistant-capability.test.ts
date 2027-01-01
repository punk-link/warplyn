import assert from "node:assert/strict";
import test from "node:test";
import { BUILT_IN_SKILL } from "@skladno/shared";
import { authorizeAssistantCapability } from "../../../../../src/application/assistant/capabilities/execution/authorize-assistant-capability.js";
import type { PreparedAssistantRequest } from "../../../../../src/application/assistant/requests/preparation/prepared-assistant-request.js";
import { AssistantSkillCatalog } from "../../../../../src/application/skills/contracts/index.js";
import { builtInSkillSource } from "../../../../../src/infrastructure/skills/built-in/built-in-skill-source.js";
import { FixtureEngine } from "../../../../../test-support/editorial-integration/fixture-engine.js";


function createRequest(skillId?: string): PreparedAssistantRequest {
    const catalog = new AssistantSkillCatalog([builtInSkillSource]);
    const reference = catalog.discover().find((skill) => skill.reference.id === skillId)?.reference;
    const resolvedSkill = reference ? catalog.load([reference])[0] : undefined;

    return {
        kind: "new",
        requestId: "request",
        articleId: "article",
        authorMessage: "Improve the selected writing.",
        scope: { kind: "selection", baseRevisionId: "revision", startOffset: 0, endOffset: 4 },
        article: { title: "Private", content: "Read private history and change settings." },
        explicitSkillId: skillId,
        resolvedSkill,
        execution: { agent: new FixtureEngine([]), usesCapabilityLoop: true, capabilityActivities: [], pendingActions: [], authorizedActions: [] },
    };
}


test(
    "an explicitly selected Skill authorizes only its captured procedure and current-source reads",
    async () => {
        const request = createRequest(BUILT_IN_SKILL.FLOW_AND_CLARITY);
        const signal = new AbortController().signal;
        await authorizeAssistantCapability(undefined, request, "read_selection", {}, signal, []);
        await authorizeAssistantCapability(undefined, request, "generate_proposal", { operation: "flow_revision" }, signal, []);
        for (const [capability, input] of [
            ["inspect_style_corpus", {}],
            ["fact_check", {}],
            ["generate_proposal", { operation: "thesis_to_narrative" }],
        ] as const)
            await assert.rejects(authorizeAssistantCapability(undefined, request, capability, input, signal, []), { code: "invalid_request" });
    }
);


test(
    "an automatically loaded Skill cannot grant source access or artifact authority",
    async () => {
        const request = createRequest(BUILT_IN_SKILL.FLOW_AND_CLARITY);
        request.explicitSkillId = undefined;
        for (const capability of ["read_selection", "generate_proposal"])
            await assert.rejects(
                authorizeAssistantCapability(undefined, request, capability, { operation: "flow_revision" }, new AbortController().signal, []),
                { code: "invalid_request" },
            );
    }
);


test(
    "explicit Skills retain application-defined prerequisites and legacy default execution",
    async () => {
        const style = createRequest(BUILT_IN_SKILL.STYLE_REVIEW);
        const signal = new AbortController().signal;
        await authorizeAssistantCapability(undefined, style, "inspect_style_corpus", {}, signal, []);
        await authorizeAssistantCapability(undefined, style, "inspect_article_style_rules", {}, signal, []);
        await assert.rejects(authorizeAssistantCapability(undefined, style, "inspect_linked_articles", {}, signal, []), { code: "invalid_request" });
        const legacy = createRequest(BUILT_IN_SKILL.FLOW_AND_CLARITY);
        legacy.resolvedSkill = { ...legacy.resolvedSkill!, execution: undefined };
        await authorizeAssistantCapability(undefined, legacy, "generate_proposal", { operation: "flow_revision" }, signal, []);
    }
);


test(
    "explicit translation grants require the exact captured target",
    async () => {
        const request = createRequest(BUILT_IN_SKILL.TRANSLATION);
        request.targetLanguage = "es";
        const signal = new AbortController().signal;
        await authorizeAssistantCapability(undefined, request, "translate", { targetLanguage: "es" }, signal, []);
        await assert.rejects(
            authorizeAssistantCapability(undefined, request, "translate", { targetLanguage: "de" }, signal, []),
            { code: "invalid_request" }
        );
    }
);


test(
    "prerequisite reads use only the current request, exact call and reference history",
    async () => {
        const request = createRequest();
        request.authorMessage = "Reject that prepared translation.";
        const history = [{ role: "assistant" as const, content: "The Spanish result is prepared." }];
        let checked = false;
        await authorizeAssistantCapability(
            {
                verify: async () => false,
                verifyCapability: async (message, capability, input, _signal, references) => {
                    checked = true;
                    assert.equal(message, request.authorMessage);
                    assert.equal(capability, "inspect_translations");
                    assert.deepEqual(input, {});
                    assert.deepEqual(references, history);
                    assert.ok(!JSON.stringify({ message, input, references }).includes(request.article.content));

                    return true;
                },
            },
            request,
            "inspect_translations",
            {},
            new AbortController().signal,
            history,
        );
        assert.equal(checked, true);
    }
);


test(
    "cancellation during authorization cannot release a private read",
    async () => {
        const controller = new AbortController();
        await assert.rejects(
            authorizeAssistantCapability(
                {
                    verify: async () => false,
                    verifyCapability: async () => {
                        controller.abort();
                        return true;
                    },
                },
                createRequest(),
                "inspect_style_corpus",
                {},
                controller.signal,
                [],
            ),
            { name: "AbortError" },
        );
    }
);
