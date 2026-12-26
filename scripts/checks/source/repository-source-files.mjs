import { execFileSync } from "node:child_process";
import { lstatSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { isSourceFile } from "./source-file-policy.mjs";


export function repositorySourceFiles({ revision, root = process.cwd() } = {}) {
    const args = revision
        ? ["ls-tree", "-r", "--name-only", "-z", revision]
        : ["ls-files", "--cached", "--others", "--exclude-standard", "-z"];
    const output = execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    const nullCharacter = String.fromCharCode(0);

    return [...new Set(output.split(nullCharacter))].filter(
        (path) => {
            if (!isSourceFile(path))
                return false;

            if (revision)
                return true;

            const absolutePath = resolve(root, path);

            return existsSync(absolutePath) && lstatSync(absolutePath).isFile();
        }
    );
}
