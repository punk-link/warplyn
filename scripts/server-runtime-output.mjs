import { readdirSync } from "node:fs";
import { join } from "node:path";


const testArtifactPattern = /\.test(?:-utils|-fixture)?\.(?:[cm]?[jt]sx?|d\.[cm]?ts)(?:\.map)?$/u;


export function serverRuntimeOutputViolations(directory) {
    const failures = [];


    function visit(path, prefix) {
        for (const entry of readdirSync(path, { withFileTypes: true })) {
            const name = `${prefix}${entry.name}`;
            if (entry.isDirectory()) {
                if (entry.name === "test-support" || entry.name === "ai-evaluation")
                    failures.push(name);
                else
                    visit(join(path, entry.name), `${name}/`);
            } else if (testArtifactPattern.test(entry.name)) {
                failures.push(name);
            }
        }
    }


    visit(directory, "");

    return failures;
}
