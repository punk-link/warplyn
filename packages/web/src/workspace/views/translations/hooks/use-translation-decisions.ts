import type { TranslationReview } from "./use-translation-review.js";

import { useState } from "react";


import { translationResultId } from "../translation-result-selection.js";


import type { TranslationsActions } from "../contracts/translations-view-actions.js";
import type { TranslationsData } from "../contracts/translations-view-data.js";


export function useTranslationDecisions(data: TranslationsData, actions: TranslationsActions, translation: TranslationReview["selection"]["translation"]) {
    const { translations = [] } = data;
    const { create, reject, edit } = actions;
    const [creating, setCreating] = useState(false);
    const [rejecting, setRejecting] = useState(false);
    const [rejectConfirmationOpen, setRejectConfirmationOpen] = useState(false);
    const [rejectionComplete, setRejectionComplete] = useState(false);
    const [rejectionLanguage, setRejectionLanguage] = useState<string>();
    const [rejectionId, setRejectionId] = useState<string>();
    const startCreate = () => {
        if (!translation)
            return;

        setCreating(true);
        void create(translationResultId(translation)).then(
            () => {
                setCreating(false);
                edit?.();
            },
            () => setCreating(false)
        );
    };
    const confirmRejection = () => {
        if (!rejectionId || !reject || !translations.some((result) => translationResultId(result) === rejectionId))
            return;

        setRejecting(true);
        void reject(rejectionId).then(
            () => {
                setRejecting(false);
                setRejectionComplete(true);
                window.setTimeout(
                    () => {
                        setRejectConfirmationOpen(false);
                        setRejectionComplete(false);
                        setRejectionLanguage(undefined);
                    },
                    300
                );
            },
            () => setRejecting(false)
        );
    };

    const openConfirmation = (open: boolean) => {
        setRejectionId(translation && translationResultId(translation));
        setRejectConfirmationOpen(open);
    };

    return {
        creation: { creating, startCreate },
        rejection: {
            rejectionLanguage,
            rejectionComplete,
            rejectionConfirmationOpen: rejectConfirmationOpen,
            rejecting,
            setRejectConfirmationOpen,
            confirmRejection,
            setRejectionLanguage,
            openConfirmation,
        },
    };
}


export type TranslationDecisions = ReturnType<typeof useTranslationDecisions>;
