import type { IntlShape } from "react-intl";
import type { EditorialProposalState } from "../state/proposals/editorial-proposal-state.js";
import type { WorkspaceView } from "../workspace-views.js";
import type { WorkspaceTabBadgeDescriptor } from "./WorkspaceTabBar.js";


export function createWorkspaceBadges(editorial: EditorialProposalState, intl: IntlShape): Partial<Record<WorkspaceView, WorkspaceTabBadgeDescriptor>> {
    const badges: Partial<Record<WorkspaceView, WorkspaceTabBadgeDescriptor>> = {};
    const staleLabel = intl.formatMessage({ id: "workspace.badges.stale" });
    const reviewLabel = intl.formatMessage({ id: "workspace.badges.review" });

    addProposalBadge(badges, editorial, staleLabel, reviewLabel);
    addFactCheckBadge(badges, editorial, intl, staleLabel);
    addTranslationBadge(badges, editorial, intl, staleLabel);

    return badges;
}


function addProposalBadge(
    badges: Partial<Record<WorkspaceView, WorkspaceTabBadgeDescriptor>>,
    editorial: EditorialProposalState,
    staleLabel: string,
    reviewLabel: string,
) {
    if (editorial.review && !editorial.accepted)
        badges.proposal = editorial.proposalStale
            ? { label: staleLabel, accessibleLabel: staleLabel, tone: "warning", display: "dot" }
            : { label: reviewLabel, accessibleLabel: reviewLabel, tone: "default" };
}


function addFactCheckBadge(
    badges: Partial<Record<WorkspaceView, WorkspaceTabBadgeDescriptor>>,
    editorial: EditorialProposalState,
    intl: IntlShape,
    staleLabel: string,
) {
    if (!editorial.factCheck)
        return;

    const stale = editorial.factCheckStale;
    if (stale && editorial.factCheck.findings.every((finding) => Boolean(finding.resolution)))
        return;

    const label = stale ? staleLabel : intl.formatNumber(editorial.factCheck.findings.length);
    const accessibleLabel = stale ? staleLabel : intl.formatMessage({ id: "workspace.badges.findings" }, { count: editorial.factCheck.findings.length });
    badges["fact-check"] = { label, accessibleLabel, tone: stale ? "warning" : "default", display: stale ? "dot" : "badge" };
}


function addTranslationBadge(
    badges: Partial<Record<WorkspaceView, WorkspaceTabBadgeDescriptor>>,
    editorial: EditorialProposalState,
    intl: IntlShape,
    staleLabel: string,
) {
    if (!editorial.translation)
        return;

    const label = editorial.translationStale ? staleLabel : intl.formatMessage({ id: "workspace.badges.ready" });
    badges.translations = {
        label,
        accessibleLabel: label,
        tone: editorial.translationStale ? "warning" : "default",
        display: editorial.translationStale ? "dot" : "badge",
    };
}
