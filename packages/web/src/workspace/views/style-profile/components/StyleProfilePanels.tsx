import { defaultGeneralSettings, type StyleReview } from "@skladno/shared";
import { useIntl } from "react-intl";
import { getDisplayLanguageName } from "../../../../i18n/display-language-name.js";
import { Banner, Button } from "../../../../ui/primitives.js";
import type { StyleProfileViewData } from "../contracts/style-profile-view-data.js";
import type { StyleProfileViewActions } from "../contracts/style-profile-view-actions.js";
import type { StyleProfileWorkflow } from "../state/hooks/use-style-profile-workflow.js";
import { StyleProfileGuidance } from "./StyleProfileGuidance.js";
import { StyleProfileInsights } from "./StyleProfileInsights.js";
import { StyleProfileReview } from "./StyleProfileReview.js";
import { StyleProfileSources } from "./StyleProfileSources.js";
import { StyleProfileTypography } from "./StyleProfileTypography.js";

type SelectableRevisions = readonly {
    revision: NonNullable<StyleProfileViewData["revisions"]>[number];
    number: number;
}[];


export function StyleProfilePanels(
    {
        data,
        actions,
        workflow,
        revisions,
    }: {
        data: StyleProfileViewData;
        actions: StyleProfileViewActions;
        workflow: StyleProfileWorkflow;
        revisions: SelectableRevisions;
    }
) {
    const { corpus, findings, findingsStale, generalSettings = defaultGeneralSettings } = data;
    return (
        <div className="min-w-0">
            <div hidden={data.section !== "profile"}>
                <StyleProfileInsights corpus={corpus} generalSettings={generalSettings} />
                <StyleProfileReview findings={findings} stale={findingsStale} />
            </div>
            <StyleTypographySection data={data} actions={actions} workflow={workflow} />
            <div hidden={data.section !== "guidance"}>
                <StyleProfileGuidance
                    data={{
                        ...workflow.guidance.data,
                        pendingAction: workflow.pendingAction,
                        hasArticle: Boolean(data.articleId),
                    }}
                    actions={workflow.guidance.actions}
                />
            </div>
            <StyleSourcesSection data={data} workflow={workflow} revisions={revisions} />
        </div>
    );
}


function StyleTypographySection(
    {
        data,
        actions,
        workflow,
    }: {
        data: StyleProfileViewData;
        actions: StyleProfileViewActions;
        workflow: StyleProfileWorkflow;
    }
) {
    const { corpus, articleId, findings } = data;
    const { pendingAction, saveTypography } = workflow;
    const intl = useIntl();

    return (
        <div hidden={data.section !== "typography"}>
            <StyleProfileTypography
                data={{
                    corpus,
                    articleId,
                    language: data.language,
                    findings,
                    busy: Boolean(pendingAction) || data.typographyStatus?.busy,
                }}
                actions={{
                    typography: actions.typography && { ...actions.typography, save: saveTypography },
                    scoped: actions.scopedTypography,
                }}
            />
            {data.typographyStatus?.message && (
                <Banner tone="error" role="alert">
                    {data.typographyStatus.message}
                </Banner>
            )}
            {data.typographyStatus?.hasProposal && actions.typography && (
                <Button variant="secondary" className="mb-4" onClick={actions.typography.openProposal}>
                    {intl.formatMessage({ id: "typography.reviewProposal" })}
                </Button>
            )}
            {findings?.typography && (
                <TypographyReviewStatus findings={findings} currentVersion={corpus?.profile?.version} />
            )}
        </div>
    );
}


function StyleSourcesSection(
    {
        data,
        workflow,
        revisions,
    }: {
        data: StyleProfileViewData;
        workflow: StyleProfileWorkflow;
        revisions: SelectableRevisions;
    }
) {
    return (
        <div hidden={data.section !== "sources"}>
            <StyleProfileSources
                data={{
                    corpus: data.corpus,
                    revisions,
                    generalSettings: data.generalSettings ?? defaultGeneralSettings,
                    pendingAction: workflow.pendingAction,
                    ...workflow.sources.data,
                }}
                actions={{
                    ...workflow.sources.actions,
                    onRemove: workflow.confirmations.selectRemoval,
                    onSetIncluded: workflow.setIncluded,
                    onSnapshot: workflow.confirmations.actions.onSelectSnapshot,
                }}
            />
        </div>
    );
}


function TypographyReviewStatus(
    {
        findings,
        currentVersion,
    }: {
        findings: StyleReview;
        currentVersion: number | undefined;
    }
) {
    const intl = useIntl();
    const typography = findings.typography;
    if (!typography)
        return null;

    return (
        <div className="mb-4 space-y-2 text-xs text-muted" role="status">
            <TypographyReviewLanguage typography={typography} />
            {findings.profileVersion !== currentVersion && (
                <Banner tone="warning">
                    {intl.formatMessage({ id: "typography.olderProfile" }, { version: findings.profileVersion })}
                </Banner>
            )}
            <TypographyEmptyReview typography={typography} />
            {typography.skipped > 0 && (
                <p>{intl.formatMessage({ id: "typography.skipped" }, { count: typography.skipped })}</p>
            )}
            {typography.local && typography.contextualRuleIds.length > 0 && (
                <p>
                    {intl.formatMessage(
                        { id: "typography.contextualSkipped" },
                        { count: typography.contextualRuleIds.length },
                    )}
                </p>
            )}
        </div>
    );
}


type TypographyReview = NonNullable<StyleReview["typography"]>;


function TypographyReviewLanguage({ typography }: { typography: TypographyReview }) {
    const intl = useIntl();
    if (!typography.capture)
        return null;

    return (
        <p>
            {intl.formatMessage(
                { id: "typography.reviewLanguage" },
                {
                    language: typography.capture.language
                        ? getDisplayLanguageName(typography.capture.language, intl.locale)
                        : intl.formatMessage({ id: "typography.unknownLanguage" }),
                },
            )}
        </p>
    );
}


function TypographyEmptyReview({ typography }: { typography: TypographyReview }) {
    const intl = useIntl();
    if (typography.occurrences.length)
        return null;

    return (
        <p>
            {intl.formatMessage(
                {
                    id:
                    typography.capture?.coverage === "unconfigured" ||
                    typography.capture?.coverage === "missing-language"
                        ? "typography.noConvention"
                        : "typography.noViolations",
                }
            )}
        </p>
    );
}
