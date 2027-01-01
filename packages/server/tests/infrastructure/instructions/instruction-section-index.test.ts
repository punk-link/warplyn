import assert from "node:assert/strict";
import fs, { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { syncBuiltinESMExports } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
    assistantInstructionRegistry,
} from "../../../src/application/assistant/instructions/registry/assistant-instruction-registry.js";
import type {
    AssistantInstructionCompositionName,
} from "../../../src/application/assistant/instructions/composition/assistant-instruction-composition-name.js";
import { AssistantInstructionSource } from "../../../src/infrastructure/instructions/assistant-instruction-source.js";
import { parseInstructionSections } from "../../../src/infrastructure/instructions/instruction-section-parser.js";


const sourceRoot = fileURLToPath(new URL("../../../src/application/assistant/instructions", import.meta.url));
const baselinePath = new URL("../../../test-support/instruction-section-baseline.json", import.meta.url);
const safeRegistrationError = { code: "invalid_registration", message: "assistant_instruction_unavailable" };


test(
    "all 79 section outputs and hashes and every composition hash equal the pre-grouping baseline",
    () => {
        const baseline = JSON.parse(readFileSync(baselinePath, "utf8"));
        const source = new AssistantInstructionSource(sourceRoot);
        assert.equal(baseline.base, "04ea5a56");
        assert.equal(assistantInstructionRegistry.length, 79);
        assert.equal(new Set(assistantInstructionRegistry.map(({ file }) => file)).size, 38);
        for (const definition of assistantInstructionRegistry) {
            const variables = Object.fromEntries(definition.variables.map((name) => [name, `synthetic:${name}`]));
            assert.deepEqual(source.render(definition.id, variables as never), baseline.assets[definition.id], definition.id);
        }

        for (const [name, hash] of Object.entries(baseline.compositions))
            assert.equal(source.getCompositionVersionHash(name as AssistantInstructionCompositionName), hash, name);
    }
);


test(
    "default instances share one eager snapshot with one read per file and no reads during rendering or validation",
    (context) => {
        const root = copyAssets();
        const previousRoot = process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR;
        process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR = root;
        const counts = new Map<string, number>();
        const originalRead = fs.readFileSync;
        const read = context.mock.method(
            fs,
            "readFileSync",
            (...args: Parameters<typeof fs.readFileSync>) => {
                const path = String(args[0]);
                if (path.startsWith(root))
                    counts.set(path, (counts.get(path) ?? 0) + 1);

                return originalRead(...args);
            },
        );
        syncBuiltinESMExports();
        try {
            const first = new AssistantInstructionSource();
            assert.equal(counts.size, 38);
            assert.deepEqual([...counts.values()], Array(38).fill(1));
            const second = new AssistantInstructionSource();
            assert.deepEqual(first.getVersionHashes(), second.getVersionHashes());
            assert.deepEqual(first.validate(), []);
            assert.deepEqual(second.validate(), []);
            first.render("editorial.unspecified", {});
            second.renderComposition({ name: "chatContext", kind: "no-article" });
            assert.deepEqual([...counts.values()], Array(38).fill(1));
            writeFileSync(join(root, "editorial/labels-and-fallbacks.md"), "broken after startup");
            assert.equal(new AssistantInstructionSource().render("editorial.unspecified", {}).text, first.render("editorial.unspecified", {}).text);
            assert.throws(() => new AssistantInstructionSource(root).render("editorial.unspecified", {}), safeRegistrationError);
        } finally {
            read.mock.restore();
            syncBuiltinESMExports();
            if (previousRoot === undefined)
                delete process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR;
            else
                process.env.WARPLYN_ASSISTANT_INSTRUCTIONS_DIR = previousRoot;

            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "sibling edits change only the edited section hash and never enter another section's output",
    () => {
        const root = copyAssets();
        try {
            const before = new AssistantInstructionSource(root);
            const file = join(root, "editorial/labels-and-fallbacks.md");
            const original = readFileSync(file, "utf8");
            const changed = original.replace("## editorial.unspecified\n\n", "## editorial.unspecified\n\nChanged sibling: ");
            assert.notEqual(original, changed);
            writeFileSync(file, changed);
            const after = new AssistantInstructionSource(root);
            assert.notEqual(after.getVersionHash("editorial.unspecified"), before.getVersionHash("editorial.unspecified"));
            for (const definition of assistantInstructionRegistry) {
                if (definition.id !== "editorial.unspecified")
                    assert.equal(after.getVersionHash(definition.id), before.getVersionHash(definition.id), definition.id);
            }

            assert.deepEqual(after.render("editorial.no-author-guidance", {}), before.render("editorial.no-author-guidance", {}));
            assert.ok(!after.render("editorial.no-author-guidance", {}).text.includes("## editorial."));
            assert.deepEqual(after.validate(), []);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "parser rejects duplicate, empty and malformed section headings without accepting outer prose",
    () => {
        for (const malformed of [
            "## example.one\n\nText.\n\n## example.one\n\nDuplicate.\n",
            "## example.one\n\n\n",
            "## example.one\nMissing blank separator.\n",
            "Unregistered preface.\n\n## example.one\n\nText.\n",
            "## example.one\n\nText.\n\n## Invalid heading\n\nText.\n",
        ])
            assert.throws(() => parseInstructionSections(malformed), safeRegistrationError);
    }
);


test(
    "missing, unregistered and invalid-variable sections fail safely while unrelated guidance stays available",
    () => {
        for (const content of [
            "## editorial.unspecified\n\nOnly one section.\n",
            "## unknown.section\n\nUnregistered guidance.\n",
            "## editorial.unspecified\n\n{{unexpected}}\n",
        ]) {
            const root = copyAssets();
            try {
                writeFileSync(join(root, "editorial/labels-and-fallbacks.md"), content);
                const source = new AssistantInstructionSource(root);
                assert.ok(source.validate().length > 0);
                assert.throws(() => source.render("editorial.no-author-guidance", {}), safeRegistrationError);
                assert.ok(source.render("assistant.writing-fidelity", {}).text.length > 0);
            } finally {
                rmSync(root, { recursive: true, force: true });
            }
        }
    }
);


test(
    "an unavailable inactive conditional section does not block another chat context",
    () => {
        const root = copyAssets();
        try {
            const file = join(root, "chat-context.md");
            const content = readFileSync(file, "utf8");
            const heading = "## assistant.chat.no-article\n\n";
            assert.ok(content.includes(heading));
            writeFileSync(file, content.slice(0, content.indexOf(heading)).slice(0, -1));
            const source = new AssistantInstructionSource(root);
            assert.ok(source.validate().some((error) => error.startsWith("assistant.chat.no-article:")));
            assert.equal(
                source.renderComposition({ name: "chatContext", kind: "selection" }).text,
                source.render("assistant.chat.selection-context", {}).text,
            );
            assert.throws(() => source.renderComposition({ name: "chatContext", kind: "no-article" }), safeRegistrationError);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


test(
    "unregistered Markdown files are diagnosed without blocking valid writing guidance",
    () => {
        const root = copyAssets();
        try {
            writeFileSync(join(root, "unregistered.md"), "Unregistered policy.\n");
            const source = new AssistantInstructionSource(root);
            assert.ok(source.validate().includes("unregistered.md: unregistered_asset"));
            assert.ok(source.render("assistant.writing-fidelity", {}).text.length > 0);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);


function copyAssets(): string {
    const root = mkdtempSync(join(tmpdir(), "warplyn-instruction-sections-"));
    cpSync(sourceRoot, root, { recursive: true });

    return root;
}
