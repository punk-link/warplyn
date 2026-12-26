import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { pathToFileURL } from "node:url";


const templateDirectory = new URL("../../distribution/winget/templates/", import.meta.url);
const manifestNames = ["PunkLink.Warplyn.yaml", "PunkLink.Warplyn.locale.en-US.yaml", "PunkLink.Warplyn.installer.yaml"];


export function generateWingetManifests(installerPath, outputRoot, { version, author }) {
    const numberPattern = /^\d+\.\d+\.\d+$/;
    assert.match(version, numberPattern, "WinGet manifests require a stable release version.");
    const punctuationPattern = /^[a-zA-Z0-9 .-]+$/;
    assert.match(author, punctuationPattern, "Expected a plain publisher name.");
    assert.equal(basename(installerPath), `Warplyn-${version}-win32-x64-setup.exe`, "Installer filename must match the release version.");
    const checksum = createHash("sha256").update(readFileSync(installerPath)).digest("hex").toUpperCase();
    const directory = join(outputRoot, version);
    mkdirSync(directory, { recursive: true });

    for (const name of manifestNames) {
        const manifest = readFileSync(new URL(name, templateDirectory), "utf8")
            .replaceAll("{{VERSION}}", version)
            .replaceAll("{{PUBLISHER}}", author)
            .replaceAll("{{INSTALLER_SHA256}}", checksum);
        const unresolvedPlaceholderPattern = /\{\{[^}]+\}\}/u;
        assert.doesNotMatch(manifest, unresolvedPlaceholderPattern, `Unresolved WinGet placeholder in ${name}.`);
        writeFileSync(join(directory, name), manifest);
    }

    return directory;
}


if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    const electronPackage = JSON.parse(readFileSync(new URL("../../packages/electron/package.json", import.meta.url), "utf8"));
    assert(process.argv[2] && process.argv[3], "Usage: node scripts/release/generate-winget-manifests.mjs <installer> <output-directory>");
    console.log(generateWingetManifests(process.argv[2], process.argv[3], electronPackage));
}
