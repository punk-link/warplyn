import { type FactCheck } from "@skladno/shared";
import { useId, useRef, useState, type RefObject } from "react";
import { useIntl, type IntlShape } from "react-intl";
import { formatDateTime } from "../../../../i18n/formatting.js";
import { ChevronDownIcon, UpdateIcon } from "../../../../ui/icons.js";
import { Button } from "../../../../ui/primitives.js";
import { handleStatusMenuKeyDown } from "../../../components/article-status/ArticleStatusBarMenu.js";
import { getProvenanceMessageId } from "../../history/revision-history-presentation.js";
import type { FactCheckActions } from "../contracts/fact-check-actions.js";
import type { FactCheckData } from "../contracts/fact-check-data.js";


export function FactCheckRunSelector({ data, selectRun }: { data: FactCheckData; selectRun: FactCheckActions["selectRun"] }) {
    const { runs = [] } = data;
    const intl = useIntl();
    const [historyOpen, setHistoryOpen] = useState(false);
    const historyTrigger = useRef<HTMLButtonElement>(null);
    const historyMenuId = useId();
    const presentation = factCheckRunPresentation(data, intl);
    const { selectedLabel } = presentation;
    const selectRunOption = (index: number | undefined) => {
        selectRun?.(index);
        setHistoryOpen(false);
        historyTrigger.current?.focus();
    };
    const focusHistoryOption = (last: boolean) => requestAnimationFrame(
        () => {
            const items = document.getElementById(historyMenuId)?.querySelectorAll<HTMLButtonElement>("[role^=menuitem]");
            items?.[last ? items.length - 1 : 0]?.focus();
        }
    );
    if (!runs.length || !selectRun)
        return null;


    return <div className="relative flex max-w-full justify-end self-end">
        <Button
            ref={historyTrigger}
            type="button"
            variant="secondary"
            compact
            className="!self-end inline-flex max-w-full items-center gap-2 !text-muted text-xs"
            aria-label={intl.formatMessage({ id: "views.factCheckHistory" })}
            aria-controls={historyOpen ? historyMenuId : undefined}
            aria-expanded={historyOpen}
            aria-haspopup="menu"
            onClick={() => setHistoryOpen((open) => !open)}
            onKeyDown={(event) => {
                if (event.key === "Escape")
                    setHistoryOpen(false);

                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                    event.preventDefault();
                    setHistoryOpen(true);
                    focusHistoryOption(event.key === "ArrowUp");
                }
            }}>
            <span className="truncate" title={selectedLabel}>{selectedLabel}</span>
            <ChevronDownIcon className={`size-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none ${historyOpen ? "rotate-180" : ""}`} />
        </Button>
        {historyOpen && (
            <FactCheckHistoryOptions data={data} presentation={presentation} controls={{ historyMenuId, setHistoryOpen, historyTrigger, selectRunOption }} />
        )}
    </div>;

}


export function currentFactCheckIndex(runs: FactCheck[], revisionId: string | undefined): number {
    return revisionId ? runs.findIndex((run) => run.reviewedRevisionId === revisionId) : -1;
}


export type { FactCheckActions } from "../contracts/fact-check-actions.js";
export type { FactCheckData } from "../contracts/fact-check-data.js";


function FactCheckHistoryOptions(
    {
        data,
        presentation,
        controls,
    }: {
        data: FactCheckData;
        presentation: ReturnType<typeof factCheckRunPresentation>;
        controls: {
            historyMenuId: string;
            setHistoryOpen: (open: boolean) => void;
            historyTrigger: RefObject<HTMLButtonElement>;
            selectRunOption: (index: number | undefined) => void;
        };
    }
) {
    const intl = useIntl();
    const { runs = [], selectedRun } = data;
    const { currentRunIndex, currentRevisionLabel, revisionLabel, runOptionLabel, formatCheckedAt } = presentation;
    const { historyMenuId, setHistoryOpen, historyTrigger, selectRunOption } = controls;

    return <div
        id={historyMenuId}
        className={(("absolute right-0 top-full z-20 mt-1 max-h-72 w-[min(24rem,calc(100vw-2rem))] overflow-y-auto " +
                    "rounded-control border border-border ") +
                "bg-surface-raised p-1 shadow-raised")}
        role="menu"
        aria-label={intl.formatMessage({ id: "views.factCheckHistory" })}
        onKeyDown={(event) => handleStatusMenuKeyDown(
            event,
            () => {
                setHistoryOpen(false);
                historyTrigger.current?.focus();
            }
        )}>
        <button
            className={(("flex min-h-9 w-full items-center gap-2 rounded-control px-2 py-1 text-left text-xs text-ink " +
                        "hover:bg-brand-soft focus:outline-none ") +
                    "focus-visible:ring-2 focus-visible:ring-brand")}
            type="button"
            role="menuitemradio"
            aria-checked={selectedRun === undefined}
            onClick={() => selectRunOption(undefined)}>
            <span className="grid size-5 shrink-0 place-items-center rounded-full border border-border bg-surface-raised text-brand">
                <UpdateIcon className="size-3" />
            </span>
            <span className="min-w-0 flex-1 truncate" title={currentRevisionLabel}>{currentRevisionLabel}</span>
            <span className="text-micro font-semibold text-muted">{intl.formatMessage({ id: "revisions.current" })}</span>
        </button>
        {runs.map(
            (run, index) => (
                index !== currentRunIndex && (
                    <button
                        key={index}
                        className={(("flex min-h-9 w-full items-center gap-2 rounded-control px-2 py-1 text-left text-xs text-ink " +
                                "hover:bg-brand-soft focus:outline-none ") +
                    "focus-visible:ring-2 focus-visible:ring-brand")}
                        type="button"
                        role="menuitemradio"
                        aria-checked={selectedRun === index}
                        onClick={() => selectRunOption(index)}>
                        <span className="grid size-5 shrink-0 place-items-center rounded-full border border-border bg-surface-raised text-brand">
                            <UpdateIcon className="size-3" />
                        </span>
                        <span className="font-semibold">{revisionLabel(run.reviewedRevisionId ?? "")}</span>
                        <span className="min-w-0 flex-1 truncate" title={runOptionLabel(run)}>
                            {run.createdAt ? formatCheckedAt(run.createdAt) : "—"}
                        </span>
                    </button>
                )
            )
        )}
    </div>;
}


function factCheckRunPresentation(data: FactCheckData, intl: IntlShape) {
    const { currentRevisionId, revisions = [], runs = [], selectedRun, revisionNumber, reusedRevisionNumbers, generalSettings } = data;
    const revisionLabel = (revisionId: string) => intl.formatMessage(
        { id: "views.revisionNumber" },
        { revisionNumber: reusedRevisionNumbers?.[revisionId] ?? revisionNumber ?? "—" }
    );
    const currentRevision = revisions.find((revision) => revision.id === currentRevisionId);
    const currentRevisionLabel = currentRevision
        ? [
            intl.formatMessage({ id: "views.revisionNumber" }, { revisionNumber: revisions.indexOf(currentRevision) + 1 }),
            currentRevision.description ?? intl.formatMessage({ id: getProvenanceMessageId(currentRevision, revisions) })
        ].join(" · ")
        : intl.formatMessage({ id: "views.factCheckCurrent" });
    const currentRunIndex = currentFactCheckIndex(runs, currentRevisionId);
    const formatCheckedAt = (checkedAt: string) => generalSettings
        ? formatDateTime(checkedAt, generalSettings.interfaceLocale, generalSettings.dateFormat, generalSettings.timeFormat, generalSettings.timeZone)
        : intl.formatDate(new Date(checkedAt), { dateStyle: "medium", timeStyle: "short" });
    const runOptionLabel = (run: FactCheck) => intl.formatMessage(
        { id: "views.factCheckRunOption" },
        { revision: revisionLabel(run.reviewedRevisionId ?? ""), dateTime: run.createdAt ? formatCheckedAt(run.createdAt) : "—" }
    );
    const selectedHistoryRun = runs[selectedRun ?? -1];
    const selectedLabel = selectedHistoryRun ? runOptionLabel(selectedHistoryRun) : currentRevisionLabel;

    return { currentRunIndex, currentRevisionLabel, revisionLabel, runOptionLabel, formatCheckedAt, selectedLabel };
}
