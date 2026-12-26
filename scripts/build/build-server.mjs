import { execFileSync } from "node:child_process";
import { lstatSync, existsSync, rmSync } from "node:fs";
import { dirname, resolve, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { serverRuntimeOutputViolations } from "./server-runtime-output.mjs";


const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const server = resolve(root, "packages/server");
const output = resolve(server, "dist");
if (relative(server, output) !== "dist" || existsSync(output) && lstatSync(output).isSymbolicLink())
    throw new Error("Refusing to clean an unexpected server build path.");

rmSync(output, { recursive: true, force: true });
execFileSync(
    process.execPath,
    [resolve(root, "node_modules/typescript/bin/tsc"), "-b", "--force", resolve(server, "tsconfig.json")],
    {
        cwd: root,
        stdio: "inherit",
    }
);
for (const directory of ["application/skills/built-in", "application/assistant/instructions"])
    execFileSync(
        process.execPath,
        [resolve(root, "scripts/build/copy-skill-assets.mjs"), `src/${directory}`, `dist/${directory}`],
        {
            cwd: server,
            stdio: "inherit",
        }
    );

const unexpected = serverRuntimeOutputViolations(output);
if (unexpected.length)
    throw new Error(`Development artifacts in production server output: ${unexpected.join(", ")}`);
