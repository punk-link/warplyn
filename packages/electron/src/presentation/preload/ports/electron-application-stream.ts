import type { ElectronStreamSubscription } from "../contracts/electron-stream-subscription.js";
export type ElectronApplicationStream = (
    subscription: ElectronStreamSubscription,
    signal?: AbortSignal,
) => Promise<void>;
