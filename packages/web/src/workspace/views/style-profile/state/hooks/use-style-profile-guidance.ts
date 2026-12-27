import { useEffect, useState } from "react";
import type { MessageId } from "../../../../../i18n/messages.js";
import type { StyleProfileViewActions } from "../../contracts/style-profile-view-actions.js";
import type { StyleProfileOperationRunner } from "../contracts/style-profile-operation-runner.js";


export function useStyleProfileGuidance(
    corpusRules: string | undefined,
    articleId: string | undefined,
    actions: Pick<StyleProfileViewActions, "getArticleRules" | "setArticleRules" | "setRules">,
    run: StyleProfileOperationRunner,
) {
    const { getArticleRules, setArticleRules, setRules } = actions;
    const [rules, setRulesDraft] = useState(corpusRules ?? "");
    const [savedRules, setSavedRules] = useState(corpusRules ?? "");
    const [articleRules, setArticleRulesDraft] = useState("");
    const [savedArticleRules, setSavedArticleRules] = useState("");
    useEffect(
        () => {
            if (!articleId)
                return;

            void getArticleRules(articleId).then(
                (nextRules) => {
                    setArticleRulesDraft(nextRules);
                    setSavedArticleRules(nextRules);
                },
                () => undefined,
            );
        },
        [articleId, getArticleRules]
    );
    useEffect(
        () => {
            const nextRules = corpusRules ?? "";
            setRulesDraft(nextRules);
            setSavedRules(nextRules);
        },
        [corpusRules]
    );

    return {
        data: { rules, savedRules, articleRules, savedArticleRules },
        actions: {
            setRules: setRulesDraft,
            setArticleRules: setArticleRulesDraft,
            onSaveRules: () =>
                run(
                    "rules",
                    () => setRules(rules),
                    () => setSavedRules(rules),
                ),
            onSaveArticleRules: () =>
                run(
                    "article-rules",
                    () => (articleId ? setArticleRules(articleId, articleRules) : Promise.resolve()),
                    () => setSavedArticleRules(articleRules),
                ),
            getRuleStatus,
        },
    };
}


function getRuleStatus(draft: string, saved: string): MessageId {
    if (!draft.trim())
        return "styleProfile.rulesNone";

    if (draft === saved)
        return "styleProfile.rulesApplied";

    return "styleProfile.rulesUnsaved";
}
