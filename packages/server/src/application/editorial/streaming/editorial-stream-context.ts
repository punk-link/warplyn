import type { Article, StyleProfile } from "@skladno/shared";
import type { EditorialEngine } from "../engine/ports/editorial-engine.js";


type EditorialContinuationScope = NonNullable<EditorialEngine["continuationScope"]>;


export interface EditorialStreamContext {
    article: Article;
    engine: EditorialEngine;
    operation: { factCheck: boolean; translation: boolean };
    correction?: { selection: { expectedRevisionId: string; occurrenceIds: string[] }; context: string };
    style?: { profile: StyleProfile; articleRules: string };
    continuation?: {
        previousResponseId?: string;
        scope?: EditorialContinuationScope;
    };
}
