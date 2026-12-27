import { useAssistantProposalRecovery } from "./recovery/hooks/use-assistant-proposal-recovery.js";
import { useProposalReviewDecisions } from "./review/hooks/use-proposal-review-decisions.js";
import { ApplicationClientError, type EditorialOperation, type FactCheck } from "@skladno/shared";

import { getDesktopTelemetryClient } from "../../../application/desktop-client.js";
import { getErrorMessageId } from "../../../i18n/errors.js";
import { useNotifications } from "../../../notifications/NotificationProvider.js";

import { getProviderLanguageName } from "../editorial/editorial-language.js";
import { acceptEditorialProposal } from "./acceptance/accept-editorial-proposal.js";
import { handleEditorialEvent } from "./streaming/handle-editorial-event.js";
import { isProposalOperation } from "./proposal-operation.js";
import { type ProposalBase } from "./contracts/proposal-base.js";


import { ProposalActionsInput, ProposalSetters } from "./contracts/proposal-actions-input.js";


export type { ProposalDecision } from "./contracts/proposal-actions-input.js";


function correctionSelection(revisionId: string, occurrenceIds?: string[]) {
    return occurrenceIds?.length ? { expectedRevisionId: revisionId, occurrenceIds } : undefined;
}


export function useProposalActions(
    { client, workspace, openWrite, intl, proposal: { base, review, accepted, stale, decisions },
        summaries: { setProposalSummaries, setProposalSummaryLocale }, results, recovery, controller, edits
    }: ProposalActionsInput,
    setters: ProposalSetters
) {
    const { notifyError } = useNotifications();
    const { articleIds: restoredArticleIds, dates: recoveredDates } = recovery;
    const telemetry = getDesktopTelemetryClient();
    const { setProposal, setBase, setDecisions, setState, setMessage } = setters;
    const { loadFactChecks, resolveFactCheck, createTranslation, rejectTranslation, setFactCheck, setStyleReview, retainTranslation } = results;


    function startProposal(operation: EditorialOperation, nextBase: ProposalBase): void {
        if (!isProposalOperation(operation))
            return;

        setBase(nextBase);
        setProposal("");
        setDecisions({});
        setProposalSummaries({});
        setProposalSummaryLocale(undefined);
    }


    function reportRequestFailure(error: unknown): void {
        if (error instanceof DOMException && error.name === "AbortError")
            return;

        setState("error");
        setMessage(
            error instanceof ApplicationClientError
                ? intl.formatMessage({ id: getErrorMessageId(error.code) }, error.parameters)
                : intl.formatMessage({ id: "errors.editorialRequestFailed" })
        );
    }


    async function request(
        operation: EditorialOperation,
        authorContext: string,
        targetLanguage?: string,
        correctedFindingIds?: string[],
        reviewMode?: "typography"
    ) {
        const article = workspace.selectedArticle;
        if (!article)
            return;

        try {
            if (reviewRequiresSavedDraft(reviewMode, article.currentRevision.content, workspace.content)) {
                setMessage(intl.formatMessage({ id: "typography.saveDraftFirst" }));
                setState("error");

                return;
            }

            const saved = reviewMode ? undefined : await workspace.save(article.id);
            const revisionId = saved?.id ?? article.currentRevisionId;
            const content = saved?.content ?? workspace.content;

            startProposal(operation, { articleId: article.id, content, revisionId, ...(correctedFindingIds?.length ? { correctedFindingIds } : {}) });

            setMessage("");
            setState("streaming");

            const requestController = new AbortController();
            controller.current = requestController;
            await client.streamEditorial(
                article.id,
                {
                    requestId: crypto.randomUUID(),
                    operation,
                    authorContext,
                    ...(reviewMode ? { reviewMode } : {}),
                    ...(targetLanguage ? { targetLanguage: getProviderLanguageName(targetLanguage) } : {}),
                    correctionSelection: correctionSelection(revisionId, correctedFindingIds),
                },
                (event) => handleEditorialEvent(
                    {
                        event,
                        articleId: article.id,
                        content,
                        revisionId,
                        operation,
                        correctedFindingIds,
                        setProposal,
                        setBase,
                        setState,
                        setMessage,
                        setFactCheck,
                        loadFactChecks,
                        setStyleReview,
                        retainTranslation,
                        intl,
                    }
                ),
                requestController.signal
            );
        } catch (error) {
            reportRequestFailure(error);
        }
    }


    async function accept(acceptedChangeIds: ReadonlySet<string>, wholeProposal = false) {
        return acceptEditorialProposal(
            { client, workspace, openWrite, intl, proposal: { base, review, accepted, stale }, edits, loadFactChecks },
            { telemetry, notifyError, dismissProposal },
            acceptedChangeIds,
            wholeProposal,
        );
    }


    const { applyAssistantResult, restoreAssistantProposal } = useAssistantProposalRecovery(
        { workspace, base, results, recovery, summaries: { setProposalSummaries, setProposalSummaryLocale } },
        setters
    );

    const dismissProposal = () => {
        if (base)
            restoredArticleIds.current.add(base.articleId);

        if (base)
            recoveredDates.current.delete(base.articleId);

        setProposal("");
        setBase(undefined);
        setDecisions({});
        openWrite();
    };
    const reviewDecisions = useProposalReviewDecisions(
        { proposal: { base, review, accepted, stale, decisions }, edits, intl },
        setters,
        { accept, dismissProposal },
        { telemetry, notifyError }
    );
    const proposeFactCorrections = (findings: FactCheck["findings"]) => {
        const authorContext = intl.formatMessage(
            { id: "assistant.factCheckCorrectionPrompt" },
            { findings: findings.map((finding) => `- ${finding.claim}\n  ${finding.rationale}`).join("\n") },
        );
        const correctedFindingIds = findings.flatMap((finding) => finding.occurrenceId ? [finding.occurrenceId] : []);
        return request("flow_revision", authorContext, undefined, correctedFindingIds);
    };

    return {
        ...reviewDecisions,
        request,
        checkTypography: () => request("style_review", "", undefined, undefined, "typography"),
        dismissProposal,
        cancel: () => controller.current?.abort(),
        loadFactChecks,
        resolveFactCheck,
        proposeFactCorrections,
        createTranslation,
        rejectTranslation,
        applyAssistantResult,
        restoreAssistantProposal,
    };
}


function reviewRequiresSavedDraft(reviewMode: string | undefined, revisionContent: string, content: string): boolean {
    return Boolean(reviewMode) && content !== revisionContent;
}
