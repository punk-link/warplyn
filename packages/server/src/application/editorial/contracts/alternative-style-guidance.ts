import type { StyleCorpusStore } from "../../capabilities/contracts/style-corpus-store.js";


export interface AlternativeStyleGuidance {
    globalRules: string;
    articleRules: string;
    learnedTraits: string[];
    phrasesToAvoid: string[];
    confidence?: string;
}


export function getAlternativeStyleGuidance(
    store: Pick<StyleCorpusStore, "getStyleCorpus" | "getArticleStyleRules">,
    articleId: string
): AlternativeStyleGuidance {
    const corpus = store.getStyleCorpus();
    return {
        globalRules: corpus.rules,
        articleRules: store.getArticleStyleRules(articleId),
        learnedTraits: corpus.profile?.traits.map((trait) => trait.label) ?? [],
        phrasesToAvoid: corpus.profile?.phrasesToAvoid ?? [],
        confidence: corpus.profile?.confidence,
    };
}
