import { RuleTester } from "eslint";
import tseslint from "typescript-eslint";

import rule from "../../../eslint-rules/max-interface-methods.mjs";


const tester = new RuleTester({ languageOptions: { parser: tseslint.parser } });
const methods = (count) => Array.from({ length: count }, (_, index) => `method${index}(): void;`).join(" ");


tester.run(
    "max-interface-methods",
    rule,
    {
        valid: [
            `interface Store { ${methods(12)} }`,
            "interface Store { run(x: string): void; run(x: number): void; value: string; }",
            {
                code: "interface Store { run(): void; get value(): string; set value(x: string); }",
                options: [{ max: 1 }]
            },
            {
                code: "interface Store { run(): void; value: string; }",
                options: [{ max: 1 }]
            },
        ],
        invalid: [
            {
                code: `interface Store { ${methods(13)} }`,
                errors: [{ messageId: "tooMany", data: { count: 13, max: 12 } }]
            },
            {
                code: "interface Store { run(): void; save?: (() => void) | null; }",
                options: [{ max: 1 }],
                errors: [{ messageId: "tooMany", data: { count: 2, max: 1 } }],
            },
        ],
    }
);
