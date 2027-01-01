import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { parse, stringify } from "yaml";

import { styleReviewSchema, translationSchema } from "../../../../src/infrastructure/editorial/engines/ai-sdk-editorial-output.js";
import { AssistantInstructionSource } from "../../../../src/infrastructure/instructions/assistant-instruction-source.js";


test(
    "schema modules load before Electron configures instruction resources",
    () => {
        const moduleUrl = new URL("../../../../src/infrastructure/editorial/engines/ai-sdk-editorial-output.ts", import.meta.url);
        execFileSync(
            process.execPath,
            ["--import", "tsx", "--input-type=module", "-e", `await import(${JSON.stringify(moduleUrl.href)});`],
            { env: { ...process.env, WARPLYN_ASSISTANT_INSTRUCTIONS_DIR: join(tmpdir(), "warplyn-no-schema-assets") }, stdio: "pipe" },
        );
    }
);


test(
    "schema descriptions use the injected instruction root for Style review and Translation",
    () => {
        const root = mkdtempSync(join(tmpdir(), "warplyn-schema-root-"));
        try {
            cpSync(fileURLToPath(new URL("../../../../src/application/assistant/instructions", import.meta.url)), root, { recursive: true });
            const file = join(root, "editorial/schema-descriptions.yaml");
            const document = parse(readFileSync(file, "utf8"));
            document.descriptions["schema-proposal"] = `Alternate root: ${document.descriptions["schema-proposal"]}`;
            writeFileSync(file, stringify(document));
            const source = new AssistantInstructionSource(root);
            assert.ok(styleReviewSchema(source).shape.proposal.description?.startsWith("Alternate root: "));
            const translation = translationSchema("French", source);
            assert.equal(translation.shape.translation.description, source.render("editorial.schema-translation", {}).text);
            assert.equal(translation.shape.title.description, source.render("editorial.schema-title", {}).text);
        } finally {
            rmSync(root, { recursive: true, force: true });
        }
    }
);
