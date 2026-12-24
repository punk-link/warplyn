import { useCallback, type Dispatch, type SetStateAction } from "react";
import type { IntlShape } from "react-intl";
import {
    applyProposalChanges,
    ArticleRevisionConflictError,
    createTextProposal,
    REVISION_PROVENANCE_KIND,
    type AssistantEditorialResult,
    type AssistantMessage,
    type EditorialOperation,
    type FactCheck,
    type TextProposal,
} from "@skladno/shared";
import { ApplicationClientError } from "@skladno/shared";
import type { EditorialWorkspaceClient } from "../../application/client.js";
import { getErrorMessageId } from "../../i18n/errors.js";
import { useNotifications } from "../../notifications/NotificationProvider.js";
import { getDesktopTelemetryClient } from "../../application/desktop-client.js";
import { beginBestEffortTelemetryCapture, captureBestEffortTelemetry } from "../telemetry.js";
import type { ArticleWorkspaceState } from "./article-workspace-state.js";
import { getProviderLanguageName } from "./editorial-language.js";
import { handleEditorialEvent, isProposalOperation, type ProposalBase, type ProposalState } from "./editorial-proposal-helpers.js";
import type { useEditorialResults } from "./editorial-results-state.js";
import { canRecoverProposal } from "./proposal-recovery.js";
import type { useProposalEdits } from "./proposal-edit-state.js";
import { restoredAcceptance, restoredProposalBase } from "./proposal-acceptance-recovery.js";
import { loadProposalDecisions, saveProposalDecisions } from "./proposal-decision-storage.js";
import { findLatestRestorableProposal } from "./latest-restorable-proposal.js";

type EditorialResultsState = ReturnType<typeof useEditorialResults>;


function correctionSelection(revisionId: string, occurrenceIds?: string[]) {
    return occurrenceIds?.length ? { expectedRevisionId: revisionId, occurrenceIds } : undefined;
}


export type ProposalDecision = "pending" | "accepted" | "rejected";


interface ProposalSetters {
    setProposal: Dispatch<SetStateAction<string>>;
    setBase: Dispatch<SetStateAction<ProposalBase | undefined>>;
    setDecisions: Dispatch<SetStateAction<Record<string, ProposalDecision>>>;
    setState: Dispatch<SetStateAction<ProposalState>>;
    setMessage: Dispatch<SetStateAction<string>>;
}


interface ProposalActionsInput {
    client: EditorialWorkspaceClient;
    workspace: ArticleWorkspaceState;
    openWrite: () => void;
    intl: IntlShape;
    proposal: {
        base: ProposalBase | undefined;
        review: TextProposal | undefined;
        accepted: boolean;
        stale: boolean;
        decisions: Record<string, ProposalDecision>;
    };
    summaries: {
        setProposalSummaries: Dispatch<SetStateAction<Record<string, string>>>;
        setProposalSummaryLocale: Dispatch<SetStateAction<string | undefined>>;
    };
    results: Pick<EditorialResultsState, "applyResult" | "loadFactChecks" | "resolveFactCheck" | "createTranslation" | "rejectTranslation" | "setFactCheck" | "setStyleReview" | "retainTranslation" | "replaceTranslations">;
    recovery: { articleIds: { current: Set<string> }; dates: { current: Map<string, string> } };
    controller: { current: AbortController | undefined };
    edits: ReturnType<typeof useProposalEdits>;
}


function acceptanceProvenance(base: ProposalBase, ids: ReadonlySet<string>, whole: boolean, replacements: Record<string, string>) {
    return {
        kind: REVISION_PROVENANCE_KIND.ACCEPTED_PROPOSAL,
        baseRevisionId: base.revisionId,
        ...(base.editorialArtifactId ? { editorialArtifactId: base.editorialArtifactId } : {}),
        ...(whole ? { wholeProposal: true } : { acceptedChangeIds: [...ids] }),
        ...(Object.keys(replacements).length ? { proposalReplacements: replacements } : {}),
    };
}


function acceptedProposalContent(
    base: ProposalBase,
    review: TextProposal,
    ids: ReadonlySet<string>,
    whole: boolean,
    acceptWhole: boolean,
    edited: boolean
): string {
    if (base.correctedFindingIds?.length && !edited) {
        const selected = acceptWhole ? new Set(review.changes.map((change) => change.id)) : ids;
        return applyProposalChanges(review, selected, true);
    }

    return whole ? review.proposedContent : applyProposalChanges(review, ids);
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
    const { applyResult, loadFactChecks, resolveFactCheck, createTranslation, rejectTranslation, setFactCheck, setStyleReview, retainTranslation, replaceTranslations } = results;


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
            if (reviewMode && workspace.content !== article.currentRevision.content) {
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
        const article = workspace.selectedArticle;
        if (!article || !base || !review || stale || accepted || !edits.effectiveReview || !edits.beginSubmission(wholeProposal))
            return;

        const replacements = Object.fromEntries(
            review.changes.filter(
                (change) => acceptedChangeIds.has(change.id) &&
            edits.replacements[change.id] !== undefined && edits.replacements[change.id] !== change.proposalLines.join("\n")
            )
                .map((change) => [change.id, edits.replacements[change.id]!])
        );
        const edited = Object.keys(replacements).length > 0;
        const completeCorrection = Boolean(base.correctedFindingIds?.length && acceptedChangeIds.size === review.changes.length);
        const acceptWhole = (wholeProposal || completeCorrection) && !edited;

        const acceptedReview = edited ? edits.effectiveReview : review;
        const content = acceptedProposalContent(
            base,
            acceptedReview,
            acceptedChangeIds,
            wholeProposal,
            completeCorrection,
            edited
        );
        try {
            const telemetryGeneration = await beginBestEffortTelemetryCapture(telemetry);
            const revision = await client.acceptProposal(
                article.id,
                {
                    baseRevisionId: base.revisionId,
                    content,
                    interfaceLocale: intl.locale,
                    provenance: acceptanceProvenance(base, acceptedChangeIds, acceptWhole, replacements),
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


    const applyAssistantResult = useCallback(
        (articleId: string, baseRevisionId: string, result: AssistantEditorialResult, editorialArtifactId?: string) => {
            const article = workspace.articles.find((item) => item.id === articleId);
            if (!article)
                return;

            if (result.proposal) {
                restoredArticleIds.current.delete(articleId);
                recoveredDates.current.delete(articleId);
                setBase(
                    {
                        articleId,
                        content: workspace.content,
                        revisionId: baseRevisionId,
                        typography: result.styleReview?.typography,
                        ...(editorialArtifactId ? { editorialArtifactId } : {}),
                    }
                );
                setProposal(result.proposal);
                setProposalSummaries({});
                setProposalSummaryLocale(undefined);
                setDecisions({});
            }

            applyResult(articleId, baseRevisionId, result, editorialArtifactId);
        },
        [applyResult, restoredArticleIds, recoveredDates, setBase, setDecisions, setProposal,
            setProposalSummaries, setProposalSummaryLocale, workspace.articles, workspace.content]
    );

    const restoreAssistantProposal = useCallback(
        (messages: AssistantMessage[] | undefined) => {
            const article = workspace.selectedArticle;
            if (!article)
                return;

            replaceTranslations(article.id, messages);
            const message = findLatestRestorableProposal(messages);
            if (!message || !canRecoverProposal(article.id, message.createdAt, base, recovery))
                return;

            restoredArticleIds.current.add(article.id);
            recoveredDates.current.set(article.id, message.createdAt);

            const restoredReview = createTextProposal(message.baseRevisionContent!, message.proposalContent!);
            const acceptance = restoredAcceptance(article, message, restoredReview);
            setBase(restoredProposalBase(article, message, Boolean(acceptance)));
            setProposal(message.proposalContent!);
            setProposalSummaries(Object.fromEntries((message.proposalSummaries ?? []).map((summary) => [summary.changeId, summary.summary])));
            setProposalSummaryLocale(message.proposalSummaryLocale);
            setDecisions(acceptance ?? loadProposalDecisions(restoredProposalBase(article, message, false)));

        },
        [replaceTranslations, restoredArticleIds, recoveredDates, recovery, base, setBase, setDecisions,
            setProposal, setProposalSummaries, setProposalSummaryLocale, workspace.selectedArticle]
    );

    const updateDecisions = (next: Record<string, ProposalDecision>) => {
        try {
            if (base)
                saveProposalDecisions(base, next);

            setDecisions(next);
        } catch (error) {
            notifyError(error, { fallbackMessage: intl.formatMessage({ id: "workspace.saveProposalReviewFailed" }) });
        }
    };
    const setDecision = (id: string, decision: ProposalDecision) => {
        if (!accepted && !stale && !edits.submitting)
            updateDecisions({ ...decisions, [id]: decision });
    };

    const markAllAccepted = () => {
        if (accepted || stale || edits.submitting)
            return;

        updateDecisions(Object.fromEntries((review?.changes ?? []).map((change) => [change.id, "accepted"])));
    };

    const resetAllDecisions = () => {
        if (!accepted && !stale && !edits.submitting)
            updateDecisions({});
    };

    const applyDecisions = async () => {
        if (!review || accepted || stale || edits.submitting || review.changes.length === 0 ||
            review.changes.some((change) => (decisions[change.id] ?? "pending") === "pending"))
            return;

        const ids = new Set(Object.entries(decisions).filter(([, decision]) => decision === "accepted").map(([id]) => id));
        if (ids.size === 0)
            return dismissProposal();

        return accept(ids, ids.size === review.changes.length);
    };

    const rejectAll = () => {
        if (accepted || stale || edits.submitting)
            return;

        updateDecisions(Object.fromEntries((review?.changes ?? []).map((change) => [change.id, "rejected"])));
        void beginBestEffortTelemetryCapture(telemetry).then((generation) => captureBestEffortTelemetry(telemetry, { kind: "proposal_reviewed", decision: "rejected" }, generation));
    };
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
    const proposeFactCorrections = (findings: FactCheck["findings"]) => {
        const authorContext = intl.formatMessage({ id: "assistant.factCheckCorrectionPrompt" }, { findings: findings.map((finding) => `- ${finding.claim}\n  ${finding.rationale}`).join("\n") });
        const correctedFindingIds = findings.flatMap((finding) => finding.occurrenceId ? [finding.occurrenceId] : []);
        return request("flow_revision", authorContext, undefined, correctedFindingIds);
    };

    return {
        setDecision,
        request,
        checkTypography: () => request("style_review", "", undefined, undefined, "typography"),
        markAllAccepted,
        resetAllDecisions,
        applyDecisions,
        rejectAll,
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
