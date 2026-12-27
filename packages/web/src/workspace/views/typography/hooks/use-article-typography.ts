import { useEffect, useState } from "react";
import type { ArticleTypography } from "@skladno/shared";


export function useArticleTypography(articleId: string | undefined, getArticle: (id: string) => Promise<ArticleTypography | undefined>) {
    const [article, setArticle] = useState<ArticleTypography>();

    const [loaded, setLoaded] = useState(false);

    const [loadFailed, setLoadFailed] = useState(false);

    const [loadAttempt, setLoadAttempt] = useState(0);

    useEffect(
        () => {
            let active = true;
            setLoaded(false);
            setLoadFailed(false);
            if (!articleId) {
                setLoaded(true);
                return;
            }

            void getArticle(articleId).then(
                (next) => {
                    if (active) {
                        setArticle(next);
                        setLoaded(true);
                    }
                },
                () => {
                    if (active)
                        setLoadFailed(true);
                }
            );

            return () => {
                active = false;
            };
        },
        [articleId, getArticle, loadAttempt]
    );

    return { article, setArticle, loaded, loadFailed, retryLoad: () => setLoadAttempt((attempt) => attempt + 1) };
}

