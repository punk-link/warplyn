import { getSourceChangeComparison } from "./source-change-comparison.mjs";
import { runVerificationChecklist } from "./verification-checklist.mjs";


if (!process.env.npm_execpath)
    throw new Error("Run this gate through npm run verify:core.");

const comparison = getSourceChangeComparison();
console.log(`Core verification comparison: ${comparison.description}`);
const staticChecks = [
    { name: "Locale topology", args: ["scripts/localization/check-locale-topology.mjs"] },
    { name: "Product model", args: ["scripts/product-model/product-model.mjs", "check"] },
    { name: "Agent documentation", args: ["scripts/checks/documentation/check-agent-docs.mjs"] },
    { name: "Complexity and file length", args: ["scripts/checks/source/complexity-check.mjs"] },
    { name: "Function size", args: ["scripts/checks/source/function-size-check.mjs", "--failures-only"] },
    { name: "Changed source line length", args: ["scripts/checks/source/check-line-length.mjs"] },
    { name: "Import boundaries", args: ["scripts/checks/architecture/web-import-boundaries.mjs"] },
    { name: "Server architecture boundaries", args: ["scripts/checks/architecture/server-architecture-boundaries.mjs"] },
    { name: "Evaluation workspace boundaries", args: ["scripts/checks/architecture/evaluation-boundaries.mjs"] },
    { name: "Model call inventory", args: ["scripts/checks/architecture/model-call-inventory.mjs"] },
    { name: "Assistant instruction assets", args: [process.env.npm_execpath, "run", "instructions:check"] },
    { name: "ESLint", args: ["node_modules/eslint/bin/eslint.js", ".", "--max-warnings", "0"] },
    { name: "Changed data properties", args: ["scripts/checks/source/check-data-properties.mjs"] },
    { name: "Typecheck", args: ["node_modules/typescript/bin/tsc", "-b"] },
    { name: "UI terminology table", args: ["--import", "tsx", "scripts/localization/generate-ui-terminology.mjs", "--check"] },
];
const tests = [
    { name: "Assistant instruction tests", args: [process.env.npm_execpath, "run", "instructions:test"] },
    { name: "Script and workspace tests", args: [process.env.npm_execpath, "test"] },
];
process.exitCode = runVerificationChecklist(staticChecks, tests) ? 0 : 1;
