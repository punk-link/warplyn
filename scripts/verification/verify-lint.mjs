import { lintVerificationChecks } from "./verification-commands.mjs";
import { runVerificationSequence } from "./verification-checklist.mjs";


process.exitCode = runVerificationSequence(lintVerificationChecks(process.argv.slice(2))) ? 0 : 1;
