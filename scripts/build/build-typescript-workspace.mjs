import { execFileSync } from "node:child_process";
import { existsSync, lstatSync, rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serverRuntimeOutputViolations } from "./server-runtime-output.mjs";


const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const workspace = process.argv[2];
if (!["shared", "electron", "ai-evaluation"].includes(workspace))
    throw new Error("Expected a supported TypeScript workspace name.");

const directory = resolve(root, "packages", workspace);
const output = resolve(directory, "dist");
if (existsSync(output) && lstatSync(output).isSymbolicLink())
    throw new Error("Refusing to clean a linked build directory.");

rmSync(output, { recursive: true, force: true });
execFileSync(
    process.execPath,
    [resolve(root, "node_modules/typescript/bin/tsc"), "-b", "--force", resolve(directory, "tsconfig.json")],
    { cwd: root, stdio: "inherit" }
);
const unexpected = serverRuntimeOutputViolations(output);
if (unexpected.length)
    throw new Error(`Development artifacts in ${workspace} output: ${unexpected.join(", ")}`);
