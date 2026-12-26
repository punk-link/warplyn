import { useState } from "react";


export function useArticleComparison(selectedArticleId: string | undefined) {
    const [comparisonArticleId, setComparisonArticleId] = useState<string>();
    return {
        id: comparisonArticleId,
        setId: setComparisonArticleId,
        open: () => selectedArticleId && setComparisonArticleId(selectedArticleId),
        close: () => setComparisonArticleId(undefined),
    };
}


export type ArticleComparison = ReturnType<typeof useArticleComparison>;

