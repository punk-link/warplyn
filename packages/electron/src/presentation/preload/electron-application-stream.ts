import type { ElectronStreamSubscription } from "./electron-stream-subscription.js";
export type ElectronApplicationStream = (
    subscription: ElectronStreamSubscription,
    signal?: AbortSignal,
) => Promise<void>;
