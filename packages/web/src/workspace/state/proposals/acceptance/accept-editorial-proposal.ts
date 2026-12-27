import { ArticleRevisionConflictError, type DesktopTelemetryClient, type TextProposal } from "@skladno/shared";
import type { Notifications } from "../../../../notifications/contracts/notifications.js";
import { beginBestEffortTelemetryCapture, captureBestEffortTelemetry } from "../../../telemetry.js";
import { acceptanceProvenance, acceptedProposalContent } from "./accepted-proposal-content.js";
import type { ProposalActionsInput } from "../contracts/proposal-actions-input.js";
import type { ProposalBase } from "../contracts/proposal-base.js";


type ProposalAcceptanceInput = Pick<ProposalActionsInput, "client" | "workspace" | "openWrite" | "intl" | "edits"> & {
    proposal: Pick<ProposalActionsInput["proposal"], "base" | "review" | "accepted" | "stale">;
    loadFactChecks: ProposalActionsInput["results"]["loadFactChecks"];
};


export async function acceptEditorialProposal(
    { client, workspace, openWrite, intl, proposal: { base, review, accepted, stale }, edits, loadFactChecks }: ProposalAcceptanceInput,
    { telemetry, notifyError, dismissProposal }: {
        telemetry: DesktopTelemetryClient | undefined; notifyError: Notifications["notifyError"]; dismissProposal: () => void;
    },
    acceptedChangeIds: ReadonlySet<string>,
    wholeProposal = false,
) {
    const article = workspace.selectedArticle;
    if (!article || !base || !review || stale || accepted || !edits.effectiveReview || !edits.beginSubmission(wholeProposal))
        return;

    const plan = createAcceptancePlan(base, review, edits.effectiveReview, edits.replacements, acceptedChangeIds, wholeProposal);
    try {
        const telemetryGeneration = await beginBestEffortTelemetryCapture(telemetry);
        const revision = await client.acceptProposal(
            article.id,
            {
                baseRevisionId: base.revisionId,
                content: plan.content,
                interfaceLocale: intl.locale,
                provenance: acceptanceProvenance(base, acceptedChangeIds, plan.acceptWhole, plan.replacements),
            }
        );

        workspace.updateRevision(article.id, revision);
        dismissProposal();
        openWrite();
        captureBestEffortTelemetry(telemetry, { kind: "proposal_reviewed", decision: "accepted" }, telemetryGeneration);

        if (base.correctedFindingIds?.length)
            await loadFactChecks();
    } catch (error) {
        if (error instanceof ArticleRevisionConflictError) {
            workspace.updateRevision(article.id, error.article.currentRevision);
            return;
        }

        notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.acceptProposalFailed" }) });
    } finally {
        edits.endSubmission();
    }
}


function createAcceptancePlan(
    base: ProposalBase,
    review: TextProposal,
    effectiveReview: TextProposal,
    replacementsById: Record<string, string>,
    acceptedChangeIds: ReadonlySet<string>,
    wholeProposal: boolean,
) {
    const replacements = Object.fromEntries(
        review.changes.filter(
            (change) => acceptedChangeIds.has(change.id) &&
            replacementsById[change.id] !== undefined && replacementsById[change.id] !== change.proposalLines.join("\n")
        )
            .map((change) => [change.id, replacementsById[change.id]!])
    );
    const edited = Object.keys(replacements).length > 0;
    const completeCorrection = Boolean(base.correctedFindingIds?.length && acceptedChangeIds.size === review.changes.length);
    const acceptWhole = (wholeProposal || completeCorrection) && !edited;

    const acceptedReview = edited ? effectiveReview : review;
    const content = acceptedProposalContent(
        base,
        acceptedReview,
        acceptedChangeIds,
        wholeProposal,
        completeCorrection,
        edited
    );

    return { content, acceptWhole, replacements };
}

