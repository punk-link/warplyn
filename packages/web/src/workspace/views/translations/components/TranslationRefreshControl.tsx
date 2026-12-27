import type { ArticleSummary } from "@skladno/shared";
import { useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useIntl } from "react-intl";
import { Button, Dialog, Select } from "../../../../ui/primitives.js";
import { getProviderLanguageName } from "../../../state/editorial/editorial-language.js";
import { translationResultId } from "../translation-result-selection.js";
import type { TranslationsActions } from "../contracts/translations-view-actions.js";
import type { Translation } from "../contracts/translations-view-types.js";


export function TranslationRefreshControl(
    { translation, linkedTranslations, stale, create }: {
        translation: Translation;
        linkedTranslations: readonly ArticleSummary[];
        stale: boolean;
        create: TranslationsActions["create"];
    }
) {
    const intl = useIntl();
    const [target, setTarget] = useState<ArticleSummary>();
    const targets = linkedTranslations.filter((article) => getProviderLanguageName(article.language ?? "") === translation.metadata.targetLanguage);
    if (!targets.length)
        return null;

    const selected = targets.find((article) => !article.draft) ?? targets[0];


    return <>
        <Button
            variant="secondary"
            disabled={stale || !selected || Boolean(selected.draft)}
            aria-describedby={selected?.draft ? "translation-refresh-draft" : undefined}
            onClick={() => setTarget(selected)}>{intl.formatMessage({ id: "views.translationRefresh" })}
        </Button>
        {selected?.draft && <p id="translation-refresh-draft" className="text-xs text-muted">{intl.formatMessage({ id: "views.translationRefreshDraft" })}</p>}
        {target && (
            <TranslationRefreshConfirmation
                target={target}
                targets={targets}
                stale={stale}
                translation={translation}
                create={create}
                setTarget={setTarget} />
        )}
    </>;
}


function RefreshTargetSelector(
    {
        target,
        targets,
        applying,
        setTarget,
    }: {
        target: ArticleSummary;
        targets: ArticleSummary[];
        applying: boolean;
        setTarget: (article: ArticleSummary | undefined) => void;
    }
) {
    const intl = useIntl();

    return <div className="mt-3">
        <Select
            aria-label={intl.formatMessage({ id: "views.translationRefreshTarget" })}
            value={target.id}
            disabled={applying}
            onChange={(event) => setTarget(targets.find((article) => article.id === event.target.value))}>
            {targets.map(
                (article) => (
                    <option key={article.id} value={article.id}>
                        {intl.formatMessage(
                            { id: "views.translationLinkedTarget" },
                            {
                                title: article.title,
                                articleId: article.id,
                                revisionId: article.sourceRevisionNumber ??
                                        article.sourceRevisionId ??
                                        ""
                            }
                        )}
                    </option>
                )
            )}
        </Select>
    </div>;
}


function useRefreshConfirmationFocus(confirmationOpen: boolean, dialog: RefObject<HTMLDialogElement | null>, cancel: RefObject<HTMLButtonElement | null>) {
    useLayoutEffect(
        () => {
            if (!confirmationOpen)
                return;

            const trigger = document.activeElement;
            const element = dialog.current;
            if (element && typeof element.showModal === "function")
                element.showModal();
            else
                element?.setAttribute("open", "");

            cancel.current?.focus();

            return () => {
                if (element?.open && typeof element.close === "function")
                    element.close();

                if (trigger instanceof HTMLElement && trigger.isConnected)
                    trigger.focus();
            };
        },
        [confirmationOpen, dialog, cancel]
    );

}


function TranslationRefreshConfirmation(
    {
        target,
        targets,
        stale,
        translation,
        create,
        setTarget,
    }: {
        target: ArticleSummary;
        targets: ArticleSummary[];
        stale: boolean;
        translation: Translation;
        create: TranslationsActions["create"];
        setTarget: (article: ArticleSummary | undefined) => void;
    }
) {
    const intl = useIntl();
    const [applying, setApplying] = useState(false);
    const dialog = useRef<HTMLDialogElement>(null);
    const cancel = useRef<HTMLButtonElement>(null);
    const confirmationOpen = true;
    useRefreshConfirmationFocus(confirmationOpen, dialog, cancel);
    const accept = async () => {
        if (
            !target ||
            stale ||
            !targets.some((article) => article.id === target.id && article.currentRevisionId === target.currentRevisionId && !article.draft)
        )
            return;

        setApplying(true);
        try {
            await create(translationResultId(translation), target);
            setTarget(undefined);
        } catch {
            return;
        } finally {
            setApplying(false);
        }
    };

    return <Dialog
        ref={dialog}
        className="w-full max-w-[calc(100vw-2rem)] sm:max-w-3xl"
        aria-labelledby="translation-refresh-title"
        onCancel={(event) => {
            event.preventDefault();
            if (!applying)
                setTarget(undefined);
        }}>
        <h2 id="translation-refresh-title" className="text-lg font-semibold">{intl.formatMessage({ id: "views.translationRefreshTitle" })}</h2>
        <p className="mt-2 text-sm leading-6 text-muted">
            {intl.formatMessage({ id: "views.translationRefreshDescription" }, { title: target.title, language: translation.metadata.targetLanguage })}
        </p>
        {targets.length > 1 && (
            <RefreshTargetSelector
                target={target}
                targets={targets}
                applying={applying}
                setTarget={setTarget} />
        )}
        <div className="mt-5 flex justify-end gap-2">
            <Button
                ref={cancel}
                variant="secondary"
                disabled={applying}
                onClick={() => setTarget(undefined)}>{intl.formatMessage({ id: "editor.cancel" })}
            </Button>
            <Button disabled={stale || Boolean(target.draft)} state={applying ? "loading" : "default"} onClick={() => void accept()}>
                {intl.formatMessage({ id: "views.translationRefreshConfirm" })}
            </Button>
        </div>
    </Dialog>;
}
