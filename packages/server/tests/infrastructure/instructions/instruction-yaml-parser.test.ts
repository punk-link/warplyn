import assert from "node:assert/strict";
import test from "node:test";
import { parseInstructionYaml } from "../../../src/infrastructure/instructions/instruction-yaml-parser.js";


const entries = [{ id: "example", entry: { group: "templates", key: "example" } }];


test(
    "standard YAML multiline scalars retain whitespace and Markdown headings exactly",
    () => {
        for (const [scalar, expected] of [
            ["|-\n    ## Heading\n\n    Body with {{variable}}.  \n", "## Heading\n\nBody with {{variable}}.  "],
            ["|\n    Line\n", "Line\n"],
            ["|+\n    Line\n\n", "Line\n\n"],
            ['"  leading and trailing  "', "  leading and trailing  "],
            ['"Unicode: café — example"', "Unicode: café — example"],
        ]) {
            const yaml = `version: 1\ntemplates:\n  example: ${scalar}`;
            assert.equal(parseInstructionYaml(yaml, entries).get("example"), expected);
            assert.equal(parseInstructionYaml(yaml.replaceAll("\n", "\r\n"), entries).get("example"), expected);
        }
    }
);
