import { useId, useRef, useState } from "react";
import { type ArticleRevisionSummary, type FactCheck, type FactCheckFinding, type GeneralSettings } from "@skladno/shared";
import { Button } from "../../ui/primitives.js";
import { ChevronDownIcon, UpdateIcon } from "../../ui/icons.js";
import { useIntl } from "react-intl";
import { formatDateTime } from "../../i18n/formatting.js";
import { getProvenanceMessageId } from "./revision-history-presentation.js";
import { handleStatusMenuKeyDown } from "../components/ArticleStatusBarMenu.js";


export interface FactCheckData {
    factCheck: FactCheck | undefined;
    currentRevisionId?: string;
    revisions?: (ArticleRevisionSummary | import("@skladno/shared").ArticleRevision)[];
    runs?: FactCheck[];
    selectedRun?: number;
    revisionNumber?: number;
    reusedRevisionNumbers?: Record<string, number>;
    stale: boolean;
    historical?: boolean;
    generalSettings?: GeneralSettings;
    checkingClaimCount?: number;
}


export interface FactCheckActions {
    runAgain: () => void;
    selectRun?: (index: number | undefined) => void;
    resolve: (findingId: string, resolution: NonNullable<FactCheckFinding["resolution"]>) => Promise<void>;
    proposeCorrections: (findings: FactCheckFinding[]) => void;
}


export function FactCheckRunSelector({ data, selectRun }: { data: FactCheckData; selectRun: FactCheckActions["selectRun"] }) {
    const { currentRevisionId, revisions = [], runs = [], selectedRun, revisionNumber, reusedRevisionNumbers, generalSettings } = data;
    const intl = useIntl();
    const [historyOpen, setHistoryOpen] = useState(false);
    const historyTrigger = useRef<HTMLButtonElement>(null);
    const historyMenuId = useId();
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

    const selectedLabel = selectedHistoryRun ? runOptionLabel(selectedHistoryRun) : currentRevisionLabel;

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
            <div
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
            </div>
        )}
    </div>;

}


export function currentFactCheckIndex(runs: FactCheck[], revisionId: string | undefined): number {
    return revisionId ? runs.findIndex((run) => run.reviewedRevisionId === revisionId) : -1;
}
