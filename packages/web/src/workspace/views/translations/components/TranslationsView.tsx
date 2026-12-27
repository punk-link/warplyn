import { useTranslationReview, type TranslationReview } from "../hooks/use-translation-review.js";
import { useTranslationDecisions, type TranslationDecisions } from "../hooks/use-translation-decisions.js";

import { useState } from "react";

import { useViewPreference } from "../../../state/preferences/hooks/useViewPreference.js";
import { NewTranslationDialog } from "./NewTranslationDialog.js";

import { translationResultId } from "../translation-result-selection.js";
import { TranslationBody } from "./TranslationBody.js";
import { TranslationRefreshControl } from "./TranslationRefreshControl.js";
import { TranslationRejectionDialog } from "./TranslationRejectionDialog.js";
import { TranslationReviewSurface } from "./TranslationReviewSurface.js";
import type { TranslationsActions } from "../contracts/translations-view-actions.js";
import type { TranslationsData } from "../contracts/translations-view-data.js";
import { TranslationsHeader } from "./TranslationsHeader.js";
import { TranslationsNavigation } from "./TranslationsNavigation.js";


export function TranslationsView({ data, actions }: { data: TranslationsData; actions: TranslationsActions }) {
    const review = useTranslationReview(data, actions);
    const decisions = useTranslationDecisions(data, actions, review.selection.translation);
    const [generationOpen, setGenerationOpen] = useState(false);
    const [displayMode, setDisplayMode] = useViewPreference<"side-by-side" | "aligned">("translations.layout", "side-by-side", ["side-by-side", "aligned"]);
    const [visibleText, setVisibleText] = useViewPreference<"source" | "translation">("translations.visible-text", "source", ["source", "translation"]);

    return <TranslationReviewSurface generation={data.generation}>
        <TranslationsHeader
            {...translationHeaderProps(
                data,
                actions,
                review,
                decisions,
                {
                    displayMode,
                    setDisplayMode,
                    openGeneration: () => setGenerationOpen(true),
                }
            )}
        />
        <TranslationsNavigation {...translationNavigationProps(data, actions, review)} />
        {generationOpen && (
            <TranslationGenerationDialog
                data={data}
                review={review}
                close={() => setGenerationOpen(false)}
                generate={actions.translate} />
        )}
        <TranslationBody
            {...review.body}
            displayMode={displayMode}
            visibleText={visibleText}
            setVisibleText={setVisibleText} />
        <TranslationRejectionDialog {...decisions.rejection} />
    </TranslationReviewSurface>;
}


function translationHeaderProps(
    data: TranslationsData,
    actions: TranslationsActions,
    review: TranslationReview,
    decisions: TranslationDecisions,
    controls: {
        displayMode: "side-by-side" | "aligned";
        setDisplayMode: (mode: "side-by-side" | "aligned") => void;
        openGeneration: () => void;
    },
): Parameters<typeof TranslationsHeader>[0] {
    const { sourceArticle, translationLanguages = [], linkedTranslations = [] } = data;
    const { create, reject, edit, openArticle } = actions;
    const { translation, linkedTranslation, selectedStale } = review.selection;
    const { translatedContent } = review.body;
    const { publishingGuidance, protectedSpansValid } = review.guidance;
    const { creating, startCreate } = decisions.creation;
    const { rejecting, setRejectionLanguage } = decisions.rejection;
    const { rejection } = decisions;

    return {
        sourceArticle: sourceArticle,
        translation: translation,
        translationLanguages: translationLanguages,
        translatedContent: translatedContent,
        publishingGuidance: publishingGuidance,
        protectedSpansValid: protectedSpansValid,
        displayMode: controls.displayMode,
        creating: creating,
        rejecting: rejecting,
        stale: selectedStale,
        edit: edit,
        reject: reject,
        translate: controls.openGeneration,
        startCreate: startCreate,
        openTranslation: linkedTranslation && openArticle ? () => {
            openArticle(linkedTranslation.id);
            edit?.();
        } : undefined,
        update: translation?.editorialArtifactId && !sourceArticle && (
            <TranslationRefreshControl
                key={translationResultId(translation)}
                translation={translation}
                linkedTranslations={linkedTranslations}
                stale={selectedStale || !protectedSpansValid}
                create={create} />
        ),
        setDisplayMode: controls.setDisplayMode,
        setRejectionLanguage: setRejectionLanguage,
        setRejectConfirmationOpen: rejection.openConfirmation
    };
}


function translationNavigationProps(
    data: TranslationsData,
    actions: TranslationsActions,
    review: TranslationReview,
): Parameters<typeof TranslationsNavigation>[0] {
    const { article, sourceArticle } = data;
    const { openArticle, selectTargetLanguage } = actions;
    const { languages, language, translation, selectedStale, results, selectResult } = review.selection;

    return {
        article: article,
        sourceArticle: sourceArticle,
        languages: languages,
        selectedLanguage: language,
        translation: translation,
        stale: selectedStale,
        openArticle: openArticle,
        selectTargetLanguage: selectTargetLanguage,
        results: results,
        selectResult: selectResult,
        generalSettings: data.generalSettings,
        revisions: data.revisions
    };
}


function TranslationGenerationDialog(
    {
        data,
        review,
        close,
        generate,
    }: {
        data: TranslationsData;
        review: TranslationReview;
        close: () => void;
        generate: TranslationsActions["translate"];
    }
) {
    const { article, translationLanguages = [], sourceContent = article.currentRevision.content, requestActive = false } = data;
    return <NewTranslationDialog
        article={article}
        content={sourceContent}
        defaults={translationLanguages}
        existing={review.selection.languages}
        viewedLanguage={review.selection.language}
        revisionNumber={data.revisionNumbers?.[article.currentRevisionId]}
        active={requestActive}
        close={close}
        generate={generate} />;
}
