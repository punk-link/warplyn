import assert from "node:assert/strict";
import test from "node:test";
import { EDITORIAL_OPERATION, ELECTRON_IPC_CHANNEL, type ElectronStreamEvent, type ElectronStreamRequest } from "@skladno/shared";

import type { ApplicationServices } from "../../../src/application/application-services.js";
import { ModelExecutionError } from "../../../src/application/model-execution/errors/model-execution-error.js";
import { MODEL_EXECUTION_ERROR } from "../../../src/application/model-execution/errors/model-execution-errors.js";
import { mapEditorialFailure } from "../../../src/application/editorial/streaming/editorial-failure-mapping.js";
import type { EditorialService } from "../../../src/application/editorial/services/editorial-service.js";
import { registerElectronStreamAdapters } from "../../../src/infrastructure/electron/electron-ipc-stream-adapter.js";
import type { ElectronIpcMain, ElectronIpcMainEvent } from "../../../src/infrastructure/electron/electron-ipc-types.js";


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
        return new Promise(
            (resolve) => {
                this.streamListener!({ sender: { send: (_channel, value) => resolve(value) } }, request);
            }
        );
    }
}


async function runFailingIpcStream(error: unknown): Promise<ElectronStreamEvent> {
    const ipc = new FailingStreamIpc();
    const editorial = {
        async *stream() {
            throw error;
        },
    } as unknown as EditorialService;
    const services = {
        settings: {
            async getSnapshot() {
                return { general: { assistantRequestTimeoutMinutes: 1 } };
            },
        },
    } as unknown as ApplicationServices;
    registerElectronStreamAdapters(ipc, services, editorial, new Map());

    return ipc.stream(
        {
            kind: "editorial",
            streamId: "test-stream",
            articleId: "test-article",
            input: { requestId: "test-request", operation: EDITORIAL_OPERATION.FLOW_REVISION },
        }
    );
}


// Product scenario: editorial-workflows.assistant-stream-failure-safe
test(
    "Electron IPC uses the shared HTTP editorial failure mapping",
    async () => {
        const codes = [
            MODEL_EXECUTION_ERROR.INVALID_OUTPUT,
            MODEL_EXECUTION_ERROR.INCOMPLETE_STREAM,
            MODEL_EXECUTION_ERROR.NETWORK,
            MODEL_EXECUTION_ERROR.PROVIDER,
            MODEL_EXECUTION_ERROR.SESSION_EXPIRED,
        ] as const;

        for (const code of codes) {
            const failure = new ModelExecutionError(code, "private provider sentinel");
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
    }
);
