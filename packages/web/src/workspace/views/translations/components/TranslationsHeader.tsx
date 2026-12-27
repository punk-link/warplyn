import { getPublishingLength, type ArticleSummary, type PublishLimitProfile } from "@skladno/shared";
import type { ReactNode } from "react";
import { useIntl } from "react-intl";
import { AlignedParagraphsIcon, SideBySideIcon } from "../../../../ui/icons.js";
import { Button, IconButton } from "../../../../ui/primitives.js";
import type { Translation } from "../contracts/translations-view-types.js";


interface TranslationsHeaderProps {
    sourceArticle?: ArticleSummary;
    translation?: Translation;
    translationLanguages: readonly string[];
    translatedContent?: string;
    publishingGuidance?: { length: ReturnType<typeof getPublishingLength>; profile: PublishLimitProfile };
    protectedSpansValid: boolean;
    displayMode: "side-by-side" | "aligned";
    creating: boolean;
    rejecting: boolean;
    stale: boolean;
    edit?: () => void;
    reject?: (targetLanguage: string) => Promise<void>;
    translate: () => void;
    startCreate: () => void;
    openTranslation?: () => void;
    update?: ReactNode;
    setDisplayMode: (mode: "side-by-side" | "aligned") => void;
    setRejectionLanguage: (language: string) => void;
    setRejectConfirmationOpen: (open: boolean) => void;
}


export function TranslationsHeader(
    {
        sourceArticle,
        translation,
        translationLanguages,
        translatedContent,
        publishingGuidance,
        protectedSpansValid,
        displayMode,
        creating,
        rejecting,
        stale,
        edit,
        reject,
        translate,
        startCreate,
        openTranslation,
        update,
        setDisplayMode,
        setRejectionLanguage,
        setRejectConfirmationOpen,
    }: TranslationsHeaderProps
) {
    const intl = useIntl();

    return <header className="shrink-0">
        <div>
            <h2 className="text-base font-semibold">{intl.formatMessage({ id: "views.translations" })}</h2>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 text-xs text-muted">
                <p>{translationLanguages.length ? intl.formatMessage({ id: "views.translationTargets" }) : intl.formatMessage({ id: "views.translationTargetsEmpty" })}</p>
                {publishingGuidance && <TranslationLengthGuidance guidance={publishingGuidance} />}
            </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
            {translatedContent && (
                <TranslationDisplayControls displayMode={displayMode} setDisplayMode={setDisplayMode} />
            )}
            <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
                <TranslationEditAction
                    sourceArticle={sourceArticle}
                    edit={edit}
                    translation={translation}
                    openTranslation={openTranslation}
                    creating={creating}
                    stale={stale}
                    protectedSpansValid={protectedSpansValid}
                    startCreate={startCreate} />
                {update}
                {translation?.editorialArtifactId && reject && (
                    <Button variant="danger" disabled={creating || rejecting} onClick={() => {
                        setRejectionLanguage(translation.metadata.targetLanguage);
                        setRejectConfirmationOpen(true);
                    }}>{intl.formatMessage({ id: "views.rejectTranslation" })}
                    </Button>
                )}
                <Button onClick={translate}>{intl.formatMessage({ id: "views.translate" })}</Button>
            </div>
        </div>
    </header>;
}


function TranslationEditAction(
    { sourceArticle, edit, translation, openTranslation, creating, stale, protectedSpansValid, startCreate }:
    Pick<TranslationsHeaderProps, "sourceArticle" | "edit" | "translation" | "openTranslation" | "creating" | "stale" | "protectedSpansValid" | "startCreate">
) {
    const intl = useIntl();
    if (sourceArticle)
        return edit ? <Button variant="secondary" onClick={edit}>{intl.formatMessage({ id: "views.editTranslation" })}</Button> : null;

    if (!translation && !openTranslation)
        return null;

    const requiresValidContent = translationContentBlocksEditing(openTranslation, stale, protectedSpansValid);

    return <Button
        variant="secondary"
        state={creating ? "loading" : "default"}
        disabled={creating || requiresValidContent}
        onClick={openTranslation ?? startCreate}>{intl.formatMessage({ id: "views.editTranslation" })}
    </Button>;
}


function translationContentBlocksEditing(openTranslation: (() => void) | undefined, stale: boolean, protectedSpansValid: boolean): boolean {
    return !openTranslation && (stale || !protectedSpansValid);
}


function TranslationLengthGuidance({ guidance: { length, profile } }: { guidance: NonNullable<TranslationsHeaderProps["publishingGuidance"]> }) {
    const intl = useIntl();
    let className: string | undefined;
    if (length.state === "over-limit")
        className = "font-semibold text-danger";
    else if (length.state === "near-limit")
        className = "font-semibold text-warning";

    return <p className="ml-auto flex flex-wrap items-center" aria-live="polite">
        <span className={className}>{profile.characterLimit === undefined
            ? intl.formatMessage({ id: "publishing.characterCount" }, { count: intl.formatNumber(length.count) })
            : intl.formatMessage({ id: "views.characterCount" }, { count: intl.formatNumber(length.count), limit: intl.formatNumber(profile.characterLimit) })}
        </span>
    </p>;
}


function TranslationDisplayControls({ displayMode, setDisplayMode }: Pick<TranslationsHeaderProps, "displayMode" | "setDisplayMode">) {
    const intl = useIntl();

    return <div className="flex items-center gap-1" aria-label={intl.formatMessage({ id: "views.translationDisplayMode" })}>
        <IconButton
            variant="quiet"
            label={intl.formatMessage({ id: "views.translationSideBySide" })}
            title={intl.formatMessage({ id: "views.translationSideBySide" })}
            aria-pressed={displayMode === "side-by-side"}
            onClick={() => setDisplayMode("side-by-side")}>
            <SideBySideIcon />
        </IconButton>
        <IconButton
            variant="quiet"
            label={intl.formatMessage({ id: "views.translationAligned" })}
            title={intl.formatMessage({ id: "views.translationAligned" })}
            aria-pressed={displayMode === "aligned"}
            onClick={() => setDisplayMode("aligned")}>
            <AlignedParagraphsIcon />
        </IconButton>
    </div>;
}
