import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { error, log } from "node:console";


const scripts = JSON.parse(readFileSync("package.json", "utf8")).scripts;
const files = [
    "AGENTS.md",
    ...globSync(
        [".codex/skills/**/*.md", ".codex/skills/*/agents/*.yaml", "docs/**/*.md", "product-model/*.md", "release-notes/*.md"]
    )
];
const failures = [];
const headings = new Map();
const linkPattern = /\]\(([^\s)]+)\)/g;
const externalPattern = /^(?:[a-z]+:|\/\/)/i;
const headingPattern = /^#{1,6}\s+(.+)$/gm;
const punctuation = /[^\p{L}\p{N}_ -]/gu;
const scriptPattern = /\bnpm run ([\w:-]+)/g;
const sourcePattern = /`((?:packages|scripts|site|docs|product-model|\.github|\.codex\/skills)\/[\w./-]+)`/g;
const generatedLandingAssetRoot = "site/public/docs/";
const skillPattern = /\$([a-z][a-z0-9-]*)\b/g;
const fencePattern = /^\s*(?:```|~~~)/;
const historicalResult = /accessibility-results[/\\]\d{4}-\d\d-\d\d\.md$/;


function hasHeading(path, anchor) {
    if (!headings.has(path)) {
        const source = readFileSync(path, "utf8");
        const names = Array.from(
            source.matchAll(headingPattern),
            ([, name]) =>
                name.trim().toLowerCase().replaceAll(punctuation, "").replaceAll(" ", "-")
        );
        headings.set(path, new Set(names));
    }

    return headings.get(path).has(anchor);
}


function checkLink(file, target, location) {
    if (externalPattern.test(target))
        return;

    const [path, anchor] = target.split("#").map(decodeURIComponent);
    const destination = path ? resolve(dirname(file), path) : resolve(file);
    if (!existsSync(destination))
        failures.push(`${location} missing link target ${target}`);
    else if (anchor && destination.endsWith(".md") && !hasHeading(destination, anchor))
        failures.push(`${location} missing heading ${target}`);
}


function checkExamples(line, location) {
    for (const [, command] of line.matchAll(scriptPattern)) {
        if (!Object.hasOwn(scripts, command))
            failures.push(`${location} unknown npm script ${command}`);
    }

    for (const [, path] of line.matchAll(sourcePattern))
        checkSourcePath(path, location);
}


function checkSourcePath(path, location) {
    if (existsSync(path) || isMappedLandingAsset(path))
        return;

    failures.push(`${location} missing source path ${path}`);
}


function isMappedLandingAsset(path) {
    if (!path.startsWith(generatedLandingAssetRoot))
        return false;

    const mappingPath = "site/localization/localize-landing-page.mjs";
    if (!existsSync(mappingPath))
        return false;

    const publicPath = `/docs/${path.slice(generatedLandingAssetRoot.length)}`;

    return readFileSync(mappingPath, "utf8").includes(`"${publicPath}"`);
}


function checkSkill(file, source) {
    const directory = dirname(dirname(file));
    const skill = join(directory, "SKILL.md");
    if (!existsSync(skill))
        failures.push(`${file} missing ${skill}`);

    for (const [, name] of source.matchAll(skillPattern)) {
        if (!existsSync(join(".codex", "skills", name, "SKILL.md")))
            failures.push(`${file} unknown skill ${name}`);
    }
}


function checkFile(file) {
    const source = readFileSync(file, "utf8");
    if (file.endsWith(".yaml"))
        return checkSkill(file, source);

    let fenced = false;
    for (const [index, line] of source.split("\n").entries()) {
        const location = `${relative(process.cwd(), file)}:${index + 1}`;
        if (fencePattern.test(line))
            fenced = !fenced;

        if (!fenced)
            checkLineLinks(file, line, location);

        if (!historicalResult.test(file))
            checkExamples(line, location);
    }
}


function checkLineLinks(file, line, location) {
    for (const [, target] of line.matchAll(linkPattern))
        checkLink(file, target, location);
}


files.forEach(checkFile);
if (failures.length) {
    error(failures.join("\n"));
    process.exitCode = 1;
} else {
    log(`Checked ${files.length} agent and development files.`);
}
