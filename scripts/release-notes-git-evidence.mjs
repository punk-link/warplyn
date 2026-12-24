import { execFileSync } from "node:child_process";
import { closeSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";


export function releaseGitEvidence(args, cwd) {
    const directory = mkdtempSync(join(tmpdir(), "warplyn-release-evidence-"));
    const path = join(directory, "stdout");
    let descriptor;
    try {
        descriptor = openSync(path, "wx", 0o600);
        execFileSync("git", args, { cwd, stdio: ["ignore", descriptor, "pipe"] });
        closeSync(descriptor);
        descriptor = undefined;

        return readFileSync(path, "utf8").trim();
    } finally {
        if (descriptor !== undefined)
            closeSync(descriptor);

        rmSync(directory, { recursive: true, force: true });
    }
}
