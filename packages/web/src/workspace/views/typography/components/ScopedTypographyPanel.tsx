import { useArticleTypography } from "../hooks/use-article-typography.js";
import {
    articleLanguages, normalizeTypographyLanguage, resolveTypography, type ArticleTypography, type StyleCorpus,
    type StyleReview, type TypographyConfigurationUpdate,
} from "@skladno/shared";
import { useId, useRef, useState } from "react";
import { useIntl } from "react-intl";
import { getDisplayLanguageName } from "../../../../i18n/display-language-name.js";
import { Banner, Button, Select } from "../../../../ui/primitives.js";
import { TypographyScopeEditor } from "./TypographyScopeEditor.js";


export function ScopedTypographyPanel(
    { data, actions }: {
        data: { corpus?: StyleCorpus; articleId?: string; language?: string; findings?: StyleReview; busy?: boolean };
        actions: {
            save: (input: TypographyConfigurationUpdate) => Promise<void>;
            getArticle: (articleId: string) => Promise<ArticleTypography | undefined>;
            check: () => Promise<void>;
        };
    }
) {
    const intl = useIntl();
    const languageHelpId = useId();
    const articleLanguage = normalizeTypographyLanguage(data.language);
    const [language, setLanguage] = useState(articleLanguage ?? "");
    const [scope, setScope] = useState("language");
    const [visited, setVisited] = useState<string[]>(articleLanguage ? [`language:${articleLanguage}`] : []);
    const { article, setArticle, loaded, loadFailed, retryLoad } = useArticleTypography(data.articleId, actions.getArticle);


    const [saving, setSaving] = useState(false);
    const savingRef = useRef(false);
    const languages = availableTypographyLanguages(data.corpus, articleLanguage);


    const activate = (nextScope: string, nextLanguage: string) => {
        setScope(nextScope);
        setLanguage(nextLanguage);
        const key = `${nextScope}:${nextLanguage}`;
        setVisited((keys) => keys.includes(key) ? keys : [...keys, key]);
    };
    const save = async (input: TypographyConfigurationUpdate) => {
        if (savingRef.current)
            throw new Error("A typography save is already in progress.");

        savingRef.current = true;
        setSaving(true);
        try {
            await actions.save(input);
            if (input.articleId)
                setArticle({ language: input.language, preferences: input.preferences });
        } finally {
            savingRef.current = false;
            setSaving(false);
        }
    };
    const current = resolveTypography(data.language, data.corpus?.typographyConfiguration, article);

    return <div className="mb-7 space-y-3">
        <TypographyLanguageScope
            language={language}
            languages={languages}
            saving={saving}
            languageHelpId={languageHelpId}
            select={(nextLanguage) => activate(scope, nextLanguage)} />
        <p id={languageHelpId} className="text-xs text-muted">{intl.formatMessage({ id: "typography.languageHint" })}</p>
        {!articleLanguage && <p role="status">{intl.formatMessage({ id: "typography.missingLanguage" })}</p>}
        <TypographyScopeChoice
            scope={scope}
            saving={saving}
            articleId={data.articleId}
            select={(nextScope) => activate(nextScope, language)} />
        {loadFailed && (
            <TypographyLoadFailure retryLoad={retryLoad} />
        )}
        {visited.map(
            (key) => {
                const [editorScope, editorLanguage] = key.split(":");
                if (!editorLanguage)
                    return null;

                return <div key={key} hidden={key !== `${scope}:${language}`}>
                    <TypographyScopeEditor data={{
                        language: editorLanguage,
                        articleLanguage,
                        articleId: editorScope === "article" ? data.articleId : undefined,
                        configuration: data.corpus?.typographyConfiguration,
                        article,
                        legacy: data.corpus?.typographyRules,
                        busy: data.busy || !loaded || saving,
                        checkAvailable: Boolean(data.articleId) && current.rules.some((rule) => rule.definition.kind !== "contextual"),
                    }} actions={{ save, check: actions.check }} />
                </div>;
            }
        )}
        <TypographyReviewFeedback findings={data.findings} loaded={loaded} currentFingerprint={current.fingerprint} />
    </div>;
}


function TypographyLanguageScope(
    {
        language,
        languages,
        saving,
        languageHelpId,
        select,
    }: {
        language: string;
        languages: string[];
        saving: boolean;
        languageHelpId: string;
        select: (language: string) => void;
    }
) {
    const intl = useIntl();

    return <label className="field-label">
        {intl.formatMessage({ id: "typography.languageScope" })}
        <Select
            value={language}
            disabled={saving}
            aria-describedby={languageHelpId}
            onChange={(event) => select(event.target.value)}>
            {!language && <option value="">{intl.formatMessage({ id: "typography.chooseLanguage" })}</option>}
            {languages.map((tag) => <option key={tag} value={tag}>{getDisplayLanguageName(tag, intl.locale)}</option>)}
        </Select>
    </label>;
}


function TypographyScopeChoice(
    {
        scope,
        saving,
        articleId,
        select,
    }: {
        scope: string;
        saving: boolean;
        articleId: string | undefined;
        select: (scope: string) => void;
    }
) {
    const intl = useIntl();

    return <label className="field-label">
        {intl.formatMessage({ id: "typography.scope" })}
        <Select value={scope} disabled={saving} onChange={(event) => select(event.target.value)}>
            <option value="language">{intl.formatMessage({ id: "typography.languagePreferences" })}</option>
            {articleId && <option value="article">{intl.formatMessage({ id: "typography.articlePreferences" })}</option>}
        </Select>
    </label>;
}


function availableTypographyLanguages(corpus: StyleCorpus | undefined, articleLanguage: string | undefined) {
    return [...new Set(
        [
            ...articleLanguages,
            ...Object.keys(corpus?.typographyConfiguration?.languages ?? {}), ...(articleLanguage ? [articleLanguage] : []),
        ]
    )];
}


function TypographyLoadFailure({ retryLoad }: { retryLoad: () => void }) {
    const intl = useIntl();

    return <Banner tone="error" role="alert">
        {intl.formatMessage({ id: "typography.loadFailed" })}
        <Button variant="contextual" onClick={retryLoad}>
            {intl.formatMessage({ id: "typography.retryLoad" })}
        </Button>
    </Banner>;
}


function TypographyReviewFeedback(
    { findings, loaded, currentFingerprint }: {
        findings: StyleReview | undefined;
        loaded: boolean;
        currentFingerprint: string;
    }
) {
    const intl = useIntl();
    const previous = findings?.typography?.capture;
    return <>
        {findings?.typography && !previous && (
            <p className="text-xs text-muted">{intl.formatMessage({ id: "typography.legacyReview" })}</p>
        )}
        {loaded && previous && previous.fingerprint !== currentFingerprint && (
            <Banner tone="warning">
                {intl.formatMessage({ id: "typography.earlierConvention" })}
            </Banner>
        )}
    </>;
}
