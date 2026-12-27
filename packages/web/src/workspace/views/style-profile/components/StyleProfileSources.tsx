import type { StyleProfileSourcesData } from "../sources/contracts/style-profile-sources-data.js";
import type { StyleProfileSourcesActions } from "../sources/contracts/style-profile-sources-actions.js";
import { StyleSampleForm } from "../sources/StyleSampleForm.js";
import type { GeneralSettings, StyleCorpus } from "@skladno/shared";
import { useIntl } from "react-intl";
import { formatDate } from "../../../../i18n/formatting.js";
import { DeleteIcon } from "../../../../ui/icons.js";
import { Button, IconButton } from "../../../../ui/primitives.js";


export function StyleProfileSources(
    {
        data,
        actions,
    }: {
        data: StyleProfileSourcesData;
        actions: StyleProfileSourcesActions;
    }
) {
    const { corpus } = data;
    const intl = useIntl();

    return (
        <section className="mb-7">
            <h2 className="mb-3 text-base font-semibold">
                {intl.formatMessage({ id: "styleProfile.writingSamples" })}
            </h2>
            <p className="mb-3 text-xs text-muted">
                {intl.formatMessage(
                    { id: "styleProfile.activeSources" },
                    { count: corpus?.items.filter((item) => item.included).length ?? 0 },
                )}
            </p>
            <StyleSampleCreationControls data={data} actions={actions} />
            <StyleSampleForm data={data} actions={actions} />
            <StyleSampleList data={data} actions={actions} />
        </section>
    );
}


function StyleSampleList({ data, actions }: { data: StyleProfileSourcesData; actions: StyleProfileSourcesActions }) {
    return (
        <div className="space-y-3">
            {data.corpus?.items.map(
                (item) => (
                    <StyleSampleCard
                        key={item.id}
                        item={item}
                        generalSettings={data.generalSettings}
                        pendingAction={data.pendingAction}
                        actions={actions}
                    />
                )
            )}
        </div>
    );
}


function StyleSampleCard(
    {
        item,
        generalSettings,
        pendingAction,
        actions,
    }: {
        item: StyleCorpus["items"][number];
        generalSettings: GeneralSettings;
        pendingAction: string | undefined;
        actions: Pick<StyleProfileSourcesActions, "onRemove" | "onSetIncluded">;
    }
) {
    const intl = useIntl();
    const { onRemove, onSetIncluded } = actions;
    return (
        <article
            className={`rounded-panel border p-3 ${item.included ? "border-border bg-surface-raised" : "border-border bg-surface"}`}
        >
            <div className="grid grid-cols-[1rem_minmax(0,1fr)_2.25rem] items-center gap-2">
                <input
                    className="size-4 accent-brand"
                    type="checkbox"
                    checked={item.included}
                    disabled={Boolean(pendingAction)}
                    aria-label={intl.formatMessage({ id: "styleProfile.include" })}
                    onChange={(event) => onSetIncluded(item.id, event.target.checked)}
                />
                <p className="min-w-0 text-sm font-semibold">{item.name}</p>
                <IconButton
                    variant="danger-quiet"
                    label={intl.formatMessage({ id: "views.remove" })}
                    disabled={Boolean(pendingAction)}
                    onClick={() => onRemove(item.id)}
                >
                    <DeleteIcon className="size-4" />
                </IconButton>
            </div>
            <StyleSampleSummary item={item} generalSettings={generalSettings} />
        </article>
    );
}


function StyleSampleSummary(
    {
        item,
        generalSettings,
    }: {
        item: StyleCorpus["items"][number];
        generalSettings: GeneralSettings;
    }
) {
    const intl = useIntl();
    return (
        <>
            <p className="mt-2 text-sm italic text-muted">{item.excerpt}</p>
            <p className="mt-2 text-xs text-muted">
                {intl.formatMessage({ id: "styleProfile.words" }, { count: item.wordCount })} ·{" "}
                {intl.formatMessage(
                    { id: "styleProfile.addedDate" },
                    {
                        date: formatDate(item.createdAt, generalSettings.dateFormat, generalSettings.timeZone),
                    },
                )}
            </p>
        </>
    );
}


function StyleSampleCreationControls(
    { data, actions }: {
        data: Pick<StyleProfileSourcesData, "revisions" | "pendingAction" | "adding">;
        actions: Pick<StyleProfileSourcesActions, "setAdding" | "onSnapshot">;
    }
) {
    const { revisions, pendingAction, adding } = data;
    const { setAdding, onSnapshot } = actions;
    const intl = useIntl();

    return <div className="mb-3 flex flex-col items-start gap-3">
        <div className="min-w-0">
            <p className="mt-1 text-xs text-muted">{intl.formatMessage({ id: "styleProfile.corpusHint" })}</p>
        </div>
        <div className="flex flex-wrap gap-2">
            <Button
                variant="quiet"
                onClick={() => onSnapshot(revisions[0]?.revision.id)}
                disabled={!revisions.length || Boolean(pendingAction)}
            >
                {intl.formatMessage({ id: "styleProfile.addRevision" })}
            </Button>
            <Button
                variant="quiet"
                aria-expanded={adding}
                aria-controls="style-profile-add-sample"
                onClick={() => setAdding((value) => !value)}
            >
                {intl.formatMessage({ id: "styleProfile.addWritingSample" })}
            </Button>
        </div>
    </div>;
}
