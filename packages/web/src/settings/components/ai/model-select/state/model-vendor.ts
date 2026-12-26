import type { AiProvider } from "@skladno/shared";

export type ModelVendor = Exclude<AiProvider, "opencode"> | "other";
