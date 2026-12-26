import { getElectronMessagesFor } from "@skladno/shared";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";


// product: cross-cutting.electron-native-copy-catalogued
test(
    "Electron native dialogs use the interface locale catalog",
    () => {
        const mainSource = readFileSync(new URL("../../src/presentation/main.ts", import.meta.url), "utf8");
        const messages = getElectronMessagesFor("en");

        const draftCheckpointFailedPattern = /Draft checkpoint failed|Warplyn could not start|Warplyn could not close cleanly/;
        assert.doesNotMatch(mainSource, draftCheckpointFailedPattern);
        assert.equal(messages["electron.draftCheckpointFailed.return"], "Return to Article");
        assert.equal(messages["electron.startFailed.title"], "Warplyn could not start");
    }
);
