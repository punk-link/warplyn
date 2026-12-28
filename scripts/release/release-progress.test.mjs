import assert from "node:assert/strict";
import test from "node:test";
import { runReleaseStep } from "./release-progress.mjs";


test(
    "long steps show elapsed progress and stop reporting before returning",
    async (t) => {
        t.mock.timers.enable({ apis: ["setInterval", "Date"] });
        const messages = [];
        let finish;
        const running = runReleaseStep(
            "Generating notes",
            () => new Promise(
                (resolve) => {
                    finish = resolve;
                }
            ),
            (message) => messages.push(message)
        );
        t.mock.timers.tick(110_000);
        assert.equal(messages.length, 1);
        t.mock.timers.tick(10_000);
        assert(messages.at(-1).includes("Generating notes (2m 0s)"));
        finish("notes");
        assert.equal(await running, "notes");
        assert(messages.at(-1).includes("done (2m 0s)"));
        const count = messages.length;
        t.mock.timers.tick(20_000);
        assert.equal(messages.length, count);
    }
);


test(
    "interactive reviews rewrite a single bounded line and clear it before permanent output and failure",
    async (t) => {
        t.mock.timers.enable({ apis: ["setInterval", "Date"] });
        const lines = [];
        let current = "";
        const terminal = {
            isTTY: true,
            columns: 80,
            cursorTo: (column) => assert.equal(column, 0),
            clearLine: (direction) => {
                assert.equal(direction, 0);
                current = "";
            },
            write: (text) => {
                assert.equal(current, "");
                assert(text.length < terminal.columns);
                current = text;
            }
        };
        const print = (message) => {
            assert.equal(current, "");
            lines.push(message);
        };
        const failure = new Error("Stopped");
        const work = async (progress) => {
            progress.update("review", "1/240 requests");
            progress.count("internal findings excluded", 12);
            progress.count("internal findings excluded", 5);
            progress.split();
            progress.update("consolidate", "98/240 requests");
            t.mock.timers.tick(2_300_000);
            assert(current.includes("38m 20s"));
            assert(current.includes("98/240 requests"));
            progress.print("Security warning");
            terminal.columns = 30;
            progress.update("verify", "99/240 requests");
            throw failure;
        };
        await assert.rejects(runReleaseStep("Notes", work, print, terminal), (error) => error === failure);
        assert.equal(lines.length, 4);
        assert.equal(lines[1], "Security warning");
        assert.equal(lines[2], "Release review: internal findings excluded: 17.");
        assert(lines[3].includes("stopped") && lines[3].includes("99/240") && lines[3].includes("splits: 1"));
        t.mock.timers.tick(120_000);
        assert.equal(current, "");
    }
);


test(
    "redirected review output summarizes repeated progress and keeps stage changes",
    async () => {
        const lines = [];
        await runReleaseStep(
            "Notes",
            (progress) => {
                for (let count = 1; count <= 100; count++)
                    progress.update("review", `${count}/240 requests`);

                progress.update("verify", "101/240 requests");
            },
            (message) => lines.push(message)
        );
        assert.equal(lines.length, 4);
        assert(lines[1].includes("review") && lines[2].includes("verify"));
        assert(lines[3].includes("done") && lines[3].includes("101/240 requests"));
    }
);


test(
    "failed steps preserve the failure and clear their progress timer",
    async (t) => {
        t.mock.timers.enable({ apis: ["setInterval"] });
        const messages = [];
        const failure = new Error("Verification failed");
        await assert.rejects(
            runReleaseStep(
                "Verifying",
                () => {
                    throw failure;
                },
                (message) => messages.push(message)
            ),
            (error) => error === failure
        );
        assert(messages.at(-1).includes("stopped"));
        const count = messages.length;
        t.mock.timers.tick(20_000);
        assert.equal(messages.length, count);
    }
);
