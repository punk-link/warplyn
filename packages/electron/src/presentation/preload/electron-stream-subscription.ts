import { type ElectronStreamEvent, type ElectronStreamRequest } from "@skladno/shared";

export type ElectronStreamSubscription =
    | {
        kind: "assistant";
        request: Extract<ElectronStreamRequest, { kind: "assistant" }>;
        onEvent: (event: Extract<ElectronStreamEvent, { kind: "assistant" }>["event"]) => void;
    }
    | {
        kind: "editorial";
        request: Extract<ElectronStreamRequest, { kind: "editorial" }>;
        onEvent: (event: Extract<ElectronStreamEvent, { kind: "editorial" }>["event"]) => void;
    };
