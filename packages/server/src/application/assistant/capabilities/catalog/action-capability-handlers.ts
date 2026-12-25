import type { Article, StyleCorpus } from "@skladno/shared";
import type { ApplicationResult } from "../../../errors/application-result.js";
import type { ActionCapability } from "../definitions/action-capability.js";

export type ActionCapabilityHandlers = Readonly<Record<ActionCapability,
    (article: Article, input: Readonly<Record<string, string>>) => ApplicationResult<Article | { rules: string } | StyleCorpus | { rejected: true }>>>;
