import assert from "node:assert/strict";
import { cpSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import {
    assistantInstructionCompositions
} from "../../packages/server/src/application/assistant/instructions/composition/assistant-instruction-compositions.ts";
import { AssistantInstructionSource } from "../../packages/server/src/infrastructure/instructions/assistant-instruction-source.ts";
import {
    assistantInstructionRegistry,
} from "../../packages/server/src/application/assistant/instructions/registry/assistant-instruction-registry.ts";
import { createAssistantConversationPrompt } from "../../packages/server/src/infrastructure/assistant/ai-sdk-assistant.ts";
import { createAssistantInstructions } from "../../packages/server/src/infrastructure/assistant/ai-sdk-assistant-executor.ts";
import { getAssistantInstructionRoot } from "../../packages/electron/src/presentation/desktop-instruction-path.ts";


const operation = process.argv[2];

if (operation === "check")
    await checkInstructionAssets();
else if (operation === "render")
    renderSyntheticFixture(process.argv[3]);
else
    throw new Error("usage: assistant-instructions.mjs <check|render> [fixture]");


async function checkInstructionAssets() {
    const sourceRoot = resolve("packages/server/src/application/assistant/instructions");
    const serverAssetsRoot = resolve("packages/server/dist/application/assistant/instructions");
    const resourcesPath = mkdtempSync(join(tmpdir(), "warplyn-instructions-package-"));
    const appPath = resolve("packages/electron");

    try {
        const source = new AssistantInstructionSource(sourceRoot);
        assertValidAssets("source", source);

        await assertBuiltServerAssets(source, serverAssetsRoot);

        const developmentRoot = getAssistantInstructionRoot({ packaged: false, appPath, resourcesPath });
        assert.equal(resolve(developmentRoot), sourceRoot, "Development Electron instructions must resolve to the source assets.");
        await assertElectronPackagesSourceAssets(sourceRoot);

        assertPackagedAssets(source, sourceRoot, resourcesPath, appPath);
        assertMissingPackagedGuidanceIsDetected(sourceRoot, resourcesPath, appPath);

        const assetCount = Object.keys(source.getVersionHashes()).length;
        const fileCount = new Set(assistantInstructionRegistry.map(({ file }) => file)).size;
        console.log(`Assistant instructions checked: ${assetCount} IDs in ${fileCount} Markdown/YAML files; source, built server, and Electron paths match.`);
    } finally {
        rmSync(resourcesPath, { recursive: true, force: true });
    }
}


async function assertBuiltServerAssets(source, serverAssetsRoot) {
    assert.ok(existsSync(serverAssetsRoot), "Built server instruction assets are missing.");
    const serverSource = await createBuiltServerInstructionSource();
    assertValidAssets("built server", serverSource);
    assert.deepEqual(serverSource.getVersionHashes(), source.getVersionHashes(), "Built server instructions differ from source assets.");
    assert.deepEqual(getCompositionHashes(serverSource), getCompositionHashes(source), "Built server compositions differ from source compositions.");
}


function assertPackagedAssets(source, sourceRoot, resourcesPath, appPath) {
    const packagedInstructionsRoot = resolve(resourcesPath, "instructions");
    cpSync(sourceRoot, packagedInstructionsRoot, { recursive: true });
    const packagedRoot = getAssistantInstructionRoot({ packaged: true, appPath, resourcesPath });
    assert.equal(resolve(packagedRoot), packagedInstructionsRoot, "Packaged Electron instructions must resolve under resources/instructions.");
    const packagedSource = withInstructionRoot(packagedRoot, () => new AssistantInstructionSource());
    assertValidAssets("packaged Electron", packagedSource);
    assert.deepEqual(packagedSource.getVersionHashes(), source.getVersionHashes(), "Packaged Electron instructions differ from source assets.");
    assert.deepEqual(getCompositionHashes(packagedSource), getCompositionHashes(source), "Packaged Electron compositions differ from source compositions.");
}


function assertMissingPackagedGuidanceIsDetected(sourceRoot, resourcesPath, appPath) {
    const incompleteResourcesPath = resolve(resourcesPath, "incomplete-package");
    const incompleteInstructionsRoot = resolve(incompleteResourcesPath, "instructions");
    cpSync(sourceRoot, incompleteInstructionsRoot, { recursive: true });
    rmSync(resolve(incompleteInstructionsRoot, "editorial", "translation-policy.md"));

    const incompleteRoot = getAssistantInstructionRoot({ packaged: true, appPath, resourcesPath: incompleteResourcesPath });
    const incompleteSource = withInstructionRoot(incompleteRoot, () => new AssistantInstructionSource());
    assert.ok(
        incompleteSource.validate().includes("editorial.translation-policy: missing_asset"),
        "Packaged instruction validation must identify missing translation guidance."
    );
    assert.throws(
        () => incompleteSource.render("editorial.translation-policy", {}),
        {
            name: "AssistantInstructionError",
            code: "missing_asset",
            message: "assistant_instruction_unavailable",
        }
    );
}


async function createBuiltServerInstructionSource() {
    const previousRoot = process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR;
    delete process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR;
    try {
        const { AssistantInstructionSource: BuiltSource } =
            await import("../../packages/server/dist/infrastructure/instructions/assistant-instruction-source.js");
        return new BuiltSource();
    } finally {
        restoreInstructionRoot(previousRoot);
    }
}


function assertValidAssets(label, source) {
    const errors = source.validate();
    assert.deepEqual(errors, [], `${label} instruction assets are invalid.`);
}


function getCompositionHashes(source) {
    return Object.fromEntries(Object.keys(assistantInstructionCompositions).map((name) => [name, source.getCompositionVersionHash(name)]));
}


async function assertElectronPackagesSourceAssets(sourceRoot) {
    const { default: config } = await import("../../packages/electron/forge.config.js");
    const packagedAssets = config.packagerConfig.extraResource.map((resource) => resolve(resource));
    assert.ok(packagedAssets.includes(sourceRoot), "Electron Forge must copy the Assistant instruction assets to resources.");
}


function withInstructionRoot(root, action) {
    const previousRoot = process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR;
    process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR = root;
    try {
        return action();
    } finally {
        restoreInstructionRoot(previousRoot);
    }
}


function restoreInstructionRoot(previousRoot) {
    if (previousRoot === undefined)
        delete process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR;
    else
        process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR = previousRoot;
}


function renderSyntheticFixture(name) {
    if (!name)
        throw new Error("Choose a named synthetic fixture. Examples: routing-article, routing-selection, chat-selection, action-intent, replacement-intent.");

    const source = new AssistantInstructionSource(resolve("packages/server/src/application/assistant/instructions"));
    const fixture = getSyntheticFixture(name, source);
    console.log(
        JSON.stringify(
            {
                fixture: name,
                compositionVersionHash: fixture.versionHash,
                instructionVersionHashes: source.getVersionHashes(),
                rendered: fixture.rendered,
            },
            null,
            2
        )
    );
}


function getSyntheticFixture(name, source) {
    switch (name) {
        case "routing-article":
            return renderRoutingFixture("article", source);
        case "routing-selection":
            return renderRoutingFixture("selection", source);
        case "chat-selection":
            return renderChatFixture("selection", source);
        case "chat-reply-selection": {
            const result = source.renderComposition({ name: "chatReply", scope: "selection" });
            return { versionHash: result.versionHash, rendered: result.text };
        }
        case "chat-no-article":
            return renderChatContextFixture("no-article", source);
        case "chat-article-unread":
            return renderChatContextFixture("article-unread", source);
        case "action-intent": {
            const result = source.renderComposition({ name: "actionIntentVerification" });
            return { versionHash: result.versionHash, rendered: result.text };
        }
        case "replacement-intent": {
            const result = source.renderComposition({ name: "replacementVerification" });
            return { versionHash: result.versionHash, rendered: result.text };
        }
        default:
            throw new Error(`Unknown synthetic Assistant instruction fixture: ${name}`);
    }
}


function renderRoutingFixture(scope, source) {
    const request = {
        interfaceLocale: "en",
        skills: [{ id: "synthetic-skill", name: "Synthetic Skill", description: "Uses synthetic fixture content only." }],
        instructions: ["Synthetic Skill instructions: preserve the example claim and return one reviewable Proposal."],
        scope,
    };
    const rendered = createAssistantInstructions(request, source);
    const composition = source.renderComposition(
        {
            name: "routing",
            interfaceLocale: request.interfaceLocale,
            availableSkills: "synthetic-skill: Synthetic Skill. Uses synthetic fixture content only.",
            resolvedSkillInstructions: request.instructions,
            scope,
        }
    );

    return { versionHash: composition.versionHash, rendered };
}


function renderChatFixture(scope, source) {
    const system = createAssistantInstructions(
        {
            interfaceLocale: "en",
            skills: [],
            instructions: [],
            scope,
        },
        source
    );
    const systemComposition = source.renderComposition(
        {
            name: "routing",
            interfaceLocale: "en",
            availableSkills: "",
            resolvedSkillInstructions: [],
            scope,
        }
    );
    const context = source.renderComposition({ name: "chatContext", kind: "selection" });
    const messages = createAssistantConversationPrompt(
        {
            message: "Explain this synthetic selection.",
            article: "",
            history: [{ role: "author", content: "Earlier synthetic question." }, { role: "assistant", content: "Earlier synthetic answer." }],
            scope,
        },
        source
    );

    return {
        versionHash: systemComposition.versionHash,
        rendered: { system, contextVersionHash: context.versionHash, messages },
    };
}


function renderChatContextFixture(kind, source) {
    const composition = source.renderComposition({ name: "chatContext", kind });
    const messages = createAssistantConversationPrompt(
        {
            message: "Answer this synthetic request.",
            article: "",
            history: [],
            scope: "article",
            ...(kind === "article-unread" ? { tools: [{ capability: "inspect_article" }] } : {}),
        },
        source
    );

    return { versionHash: composition.versionHash, rendered: { context: composition.text, messages } };
}
