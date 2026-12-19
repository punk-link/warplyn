import assert from "node:assert/strict";
import test from "node:test";
import { EDITORIAL_OPERATION, ELECTRON_IPC_CHANNEL, type ElectronStreamEvent, type ElectronStreamRequest } from "@skladno/shared";

import type { ApplicationServices } from "../../application/application-services.js";
import { EditorialEngineError } from "../../application/editorial/engine/editorial-engine-error.js";
import { EDITORIAL_ENGINE_ERROR } from "../../application/editorial/engine/editorial-engine-errors.js";
import { mapEditorialFailure } from "../../application/editorial/editorial-failure-mapping.js";
import type { EditorialService } from "../../application/editorial/editorial-service.js";
import { registerElectronStreamAdapters } from "./electron-ipc-stream-adapter.js";
import type { ElectronIpcMain, ElectronIpcMainEvent } from "./electron-ipc-types.js";


const privateIpcErrorPattern = /private provider sentinel/;


class FailingStreamIpc implements ElectronIpcMain {
    private streamListener?: (event: ElectronIpcMainEvent, payload: unknown) => void;


    handle(): void {
        throw new Error("Unexpected invoke handler registration");
    }


    on(channel: string, listener: (event: ElectronIpcMainEvent, payload: unknown) => void): void {
        if (channel === ELECTRON_IPC_CHANNEL.stream)
            this.streamListener = listener;
    }


    stream(request: ElectronStreamRequest): Promise<ElectronStreamEvent> {
        return new Promise((resolve) => {
            this.streamListener!({ sender: { send: (_channel, value) => resolve(value) } }, request);
        });
    }
}


async function runFailingIpcStream(error: unknown): Promise<ElectronStreamEvent> {
    const ipc = new FailingStreamIpc();
    const editorial = {
        async *stream() {
            throw error;
        },
    } as unknown as EditorialService;
    registerElectronStreamAdapters(ipc, {} as ApplicationServices, editorial, new Map());

    return ipc.stream({
        kind: "editorial",
        streamId: "test-stream",
        articleId: "test-article",
        input: { requestId: "test-request", operation: EDITORIAL_OPERATION.FLOW_REVISION },
    });
}


// Product scenario: editorial-workflows.assistant-stream-failure-safe
test("Electron IPC uses the shared HTTP editorial failure mapping", async () => {
    const codes = [
        EDITORIAL_ENGINE_ERROR.INVALID_OUTPUT,
        EDITORIAL_ENGINE_ERROR.INCOMPLETE_STREAM,
        EDITORIAL_ENGINE_ERROR.NETWORK,
        EDITORIAL_ENGINE_ERROR.PROVIDER,
        EDITORIAL_ENGINE_ERROR.SESSION_EXPIRED,
    ] as const;

    for (const code of codes) {
        const failure = new EditorialEngineError(code, "private provider sentinel");
        const result = await runFailingIpcStream(failure);
        assert.equal(result.kind, "editorial");
        assert.equal(result.event.type, "error");
        if (result.kind === "editorial" && result.event.type === "error") {
            const expected = mapEditorialFailure(failure);
            assert.equal(result.event.code, expected.code);
            assert.equal(result.event.errorCode, expected.errorCode);
            assert.doesNotMatch(JSON.stringify(result), privateIpcErrorPattern);
        }
    }
});
