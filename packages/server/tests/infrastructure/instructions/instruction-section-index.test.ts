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
import { parse, stringify } from "yaml";
import { parseInstructionYaml } from "../../../src/infrastructure/instructions/instruction-yaml-parser.js";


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
        assert.equal(new Set(assistantInstructionRegistry.map(({ file }) => file)).size, 26);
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
            assert.equal(counts.size, 26);
            assert.deepEqual([...counts.values()], Array(26).fill(1));
            const second = new AssistantInstructionSource();
            assert.deepEqual(first.getVersionHashes(), second.getVersionHashes());
            assert.deepEqual(first.validate(), []);
            assert.deepEqual(second.validate(), []);
            first.render("editorial.unspecified", {});
            second.renderComposition({ name: "chatContext", kind: "no-article" });
            assert.deepEqual([...counts.values()], Array(26).fill(1));
            writeFileSync(join(root, "editorial/labels-and-fallbacks.yaml"), "broken after startup");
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
            const file = join(root, "editorial/labels-and-fallbacks.yaml");
            const original = readFileSync(file, "utf8");
            const document = parse(original);
            document.fallbacks.unspecified = "Changed sibling";
            const changed = stringify(document);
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
    "YAML rejects duplicate, unknown, missing, empty and malformed structures",
    () => {
        for (const malformed of [
            "version: 1\nversion: 1\ntemplates: { example: Text }",
            "version: 1\ntemplates: { example: Text, extra: Unknown }",
            "version: 1\ntemplates: {}",
            "version: 1\ntemplates: { example: '' }",
            "version: 2\ntemplates: { example: Text }",
            "templates: { example: Text }",
            "version: '1'\ntemplates: { example: Text }",
            "version: 1\ntemplates: { example: null }",
            "version: 1\ntemplates: { example: true }",
            "version: 1\ntemplates: { example: { text: Text } }",
            "version: 1\ntemplates: { example: 42 }",
            "version: 1\ntemplates: { example: [Text] }",
            "version: 1\ntemplates: { example: &anchor Text }",
            "version: 1\ntemplates: { example: *anchor }",
            "version: 1\ntemplates: { example: !custom Text }",
            "version: 1\ntemplates: { example: Text }\n---\nversion: 1",
            "version: 1\nunknown: Text\ntemplates: { example: Text }",
            "version: 1\ntemplates: [Text]",
            "version: 1\ntemplates: { example: Text, example: Duplicate }",
            "version: 1\ntemplates: { example: Text",
        ])
            assert.throws(
                () => parseInstructionYaml(malformed, [{ id: "example", entry: { group: "templates", key: "example" } }]),
                safeRegistrationError,
            );
    }
);


test(
    "missing, unregistered and invalid-variable sections fail safely while unrelated guidance stays available",
    () => {
        for (const content of [
            "version: 1\nfallbacks: { unspecified: Only one entry }",
            "version: 1\nunknown: Unregistered guidance",
            readFileSync(join(sourceRoot, "editorial/labels-and-fallbacks.yaml"), "utf8").replace("Unspecified", "{{unexpected}}"),
        ]) {
            const root = copyAssets();
            try {
                writeFileSync(join(root, "editorial/labels-and-fallbacks.yaml"), content);
                const source = new AssistantInstructionSource(root);
                assert.ok(source.validate().length > 0);
                assert.throws(() => source.render("editorial.unspecified", {}), safeRegistrationError);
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
            const file = join(root, "chat-context.yaml");
            const content = readFileSync(file, "utf8");
            const document = parse(content);
            document.fallbacks["no-article"] = "{{unexpected}}";
            writeFileSync(file, stringify(document));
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
    "unregistered Markdown and YAML files are diagnosed without blocking valid writing guidance",
    () => {
        const root = copyAssets();
        try {
            writeFileSync(join(root, "unregistered.md"), "Unregistered policy.\n");
            writeFileSync(join(root, "unregistered.yaml"), "version: 1\n");
            writeFileSync(join(root, "unregistered.yml"), "version: 1\n");
            const source = new AssistantInstructionSource(root);
            assert.ok(source.validate().includes("unregistered.md: unregistered_asset"));
            assert.ok(source.validate().includes("unregistered.yaml: unregistered_asset"));
            assert.ok(source.validate().includes("unregistered.yml: unregistered_asset"));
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
