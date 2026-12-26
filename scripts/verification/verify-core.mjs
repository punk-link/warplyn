import { coreStaticChecks, coreTestChecks } from "./verification-commands.mjs";
import { getSourceChangeComparison } from "./source-change-comparison.mjs";
import { runVerificationChecklist } from "./verification-checklist.mjs";


if (!process.env.npm_execpath)
    throw new Error("Run this gate through npm run verify:core.");

const comparison = getSourceChangeComparison();
console.log(`Core verification comparison: ${comparison.description}`);
const staticChecks = coreStaticChecks();
const tests = coreTestChecks();
process.exitCode = runVerificationChecklist(staticChecks, tests) ? 0 : 1;
