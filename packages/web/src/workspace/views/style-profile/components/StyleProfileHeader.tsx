import type { StyleCorpus } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Banner, Button } from "../../../../ui/primitives.js";


export function StyleProfileHeader(
    {
        corpus,
        rebuilt,
        pendingAction,
        rebuild,
    }: {
        corpus: StyleCorpus | undefined;
        rebuilt: boolean;
        pendingAction: string | undefined;
        rebuild: () => void;
    }
) {
    const intl = useIntl();
    const activeCount = corpus?.items.filter((item) => item.included).length ?? 0;
    return (
        <>
            <header className="mb-6 shrink-0 flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-semibold">{intl.formatMessage({ id: "views.styleProfile" })}</h1>
                    <StyleProfileSummary corpus={corpus} />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                    {rebuilt && (
                        <span className="text-xs text-success" role="status">
                            {intl.formatMessage({ id: "styleProfile.rebuilt" }, { count: activeCount })}
                        </span>
                    )}
                    <Button
                        variant="secondary"
                        state={pendingAction === "rebuild" ? "loading" : "default"}
                        disabled={corpus?.status === "empty" || Boolean(pendingAction)}
                        onClick={rebuild}
                    >
                        {intl.formatMessage({ id: "styleProfile.rebuild" })}
                    </Button>
                </div>
            </header>
            {corpus?.profile?.confidence === "low" && (
                <Banner className="mb-4" tone="warning">
                    {intl.formatMessage(
                        {
                            id: corpus.profile.corpusItemCount ? "styleProfile.lowConfidence" : "typography.rulesOnly",
                        }
                    )}
                </Banner>
            )}
        </>
    );
}


function StyleProfileSummary({ corpus }: { corpus: StyleCorpus | undefined }) {
    const intl = useIntl();
    const activeCount = corpus?.items.filter((item) => item.included).length ?? 0;
    const summary = corpus?.profile
        ? intl.formatMessage(
            { id: "styleProfile.summary" },
            {
                version: corpus.profile.version,
                confidence: corpus.profile.confidence,
                separator: " · ",
            },
        )
        : intl.formatMessage({ id: "styleProfile.none" });

    return (
        <p className="mt-1 text-xs text-muted">
            {summary} · {intl.formatMessage({ id: "styleProfile.activeSources" }, { count: activeCount })}
            {corpus?.status === "outdated" ? ` · ${intl.formatMessage({ id: "styleProfile.outdated" })}` : ""}
        </p>
    );
}
