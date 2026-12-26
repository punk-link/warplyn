import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";


const checker = fileURLToPath(new URL("./check-agent-docs.mjs", import.meta.url));


test(
    "documentation checks relative links, headings, commands, source paths and skill launchers",
    async (context) => {
        const root = await mkdtemp(resolve(tmpdir(), "warplyn-docs-"));
        context.after(() => rm(root, { recursive: true, force: true }));
        const check = () => spawnSync(process.execPath, [checker], { cwd: root, encoding: "utf8" });
        const skill = resolve(root, ".codex/skills/example");
        await mkdir(resolve(skill, "agents"), { recursive: true });
        await mkdir(resolve(root, "docs/development"), { recursive: true });
        await writeFile(resolve(root, "package.json"), JSON.stringify({ scripts: { verify: "node verify.mjs" } }));
        await writeFile(resolve(root, "docs/development/guide.md"), "# Local checks\n\n`npm run verify`");
        await writeFile(resolve(skill, "SKILL.md"), "[Guide](../../../docs/development/guide.md#local-checks)");
        await writeFile(resolve(skill, "agents/openai.yaml"), 'default_prompt: "Use $example"');
        await writeFile(resolve(root, "AGENTS.md"), "[Skill](.codex/skills/example/SKILL.md) [Remote](https://example.org)");
        const valid = check();
        assert.equal(valid.status, 0, valid.stderr);

        await mkdir(resolve(root, "site/localization"), { recursive: true });
        await writeFile(resolve(skill, "SKILL.md"), "`site/public/docs/images/editorial-assistant-example.png`");
        const landingMap = resolve(root, "site/localization/localize-landing-page.mjs");
        await writeFile(landingMap, 'new Map([["/docs/images/editorial-assistant-example.png", "workspace.png"]]);');
        const mappedLandingAsset = check();
        assert.equal(mappedLandingAsset.status, 0, mappedLandingAsset.stderr);

        await writeFile(landingMap, 'new Map([["/docs/images/other.png", "workspace.png"]]);');
        const unmappedLandingAsset = check();
        assert.equal(unmappedLandingAsset.status, 1);
        assert.ok(unmappedLandingAsset.stderr.includes("site/public/docs/images/editorial-assistant-example.png"), unmappedLandingAsset.stderr);

        await writeFile(resolve(skill, "agents/openai.yaml"), 'default_prompt: "Use $unknown"');
        await writeFile(
            resolve(root, "AGENTS.md"),
            [
                "[Missing](missing.md)", "[Heading](docs/development/guide.md#unknown)", "`npm run missing`", "`scripts/missing.mjs`",
            ].join("\n")
        );
        const invalid = check();
        assert.equal(invalid.status, 1);
        for (const problem of ["missing.md", "#unknown", "unknown npm script missing", "scripts/missing.mjs", "unknown skill unknown"])
            assert.ok(invalid.stderr.includes(problem), invalid.stderr);
    }
);


test(
    "documentation and root registry indexes reject broken links and accept valid navigation",
    async (context) => {
        const root = await mkdtemp(resolve(tmpdir(), "warplyn-doc-indexes-"));
        context.after(() => rm(root, { recursive: true, force: true }));
        await mkdir(resolve(root, "docs/development"), { recursive: true });
        await writeFile(resolve(root, "package.json"), JSON.stringify({ scripts: {} }));
        await writeFile(resolve(root, "AGENTS.md"), "# Instructions");
        await writeFile(resolve(root, "docs/development/guide.md"), "# Local checks");
        for (const [index, link] of [
            ["docs/README.md", "development/guide.md#local-checks"],
            ["product-model/README.md", "../docs/development/guide.md#local-checks"],
            ["release-notes/README.md", "../docs/development/guide.md#local-checks"],
        ]) {
            await mkdir(dirname(resolve(root, index)), { recursive: true });
            await writeFile(resolve(root, index), "[Missing](missing.md)");
            const invalid = spawnSync(process.execPath, [checker], { cwd: root, encoding: "utf8" });
            assert.equal(invalid.status, 1);
            assert.ok(invalid.stderr.includes("missing.md"), invalid.stderr);
            await writeFile(resolve(root, index), `[Guide](${link})`);
            const valid = spawnSync(process.execPath, [checker], { cwd: root, encoding: "utf8" });
            assert.equal(valid.status, 0, valid.stderr);
        }
    }
);
