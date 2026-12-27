import { useRef } from "react";
import { useIntl } from "react-intl";
import { Banner, Button, DisclosureRegion, Field, TextareaField } from "../../../../ui/primitives.js";
import type { StyleProfileSourcesData } from "./contracts/style-profile-sources-data.js";
import type { StyleProfileSourcesActions } from "./contracts/style-profile-sources-actions.js";


export function StyleSampleForm({ data, actions }: { data: StyleProfileSourcesData; actions: StyleProfileSourcesActions }) {
    const { adding, validationFailed, uploadFailed } = data;
    const intl = useIntl();
    return (
        <DisclosureRegion id="style-profile-add-sample" expanded={adding}>
            <div className="mb-3 rounded-panel border border-border bg-surface p-3">
                <StyleSampleFields data={data} actions={actions} />
                {validationFailed && (
                    <p className="mt-3 text-xs text-muted" role="alert">
                        {intl.formatMessage({ id: "styleProfile.required" })}
                    </p>
                )}
                {uploadFailed && (
                    <Banner className="mt-3" tone="warning" role="alert">
                        {intl.formatMessage({ id: "styleProfile.invalidFile" })}
                    </Banner>
                )}
                <p className="mt-1 text-xs text-muted">{intl.formatMessage({ id: "styleProfile.sourceNameHint" })}</p>
                <StyleSampleImportActions data={data} actions={actions} />
            </div>
        </DisclosureRegion>
    );
}


function StyleSampleFields(
    {
        data,
        actions,
    }: {
        data: Pick<StyleProfileSourcesData, "name" | "content" | "validationFailed">;
        actions: Pick<StyleProfileSourcesActions, "setName" | "setContent">;
    }
) {
    const { name, content, validationFailed } = data;
    const { setName, setContent } = actions;
    const intl = useIntl();

    return (
        <>
            {" "}
            <label className="field-label mb-1" htmlFor="style-profile-source-name">
                {intl.formatMessage({ id: "styleProfile.sourceName" })}
            </label>
            <Field
                id="style-profile-source-name"
                placeholder={intl.formatMessage({ id: "styleProfile.sourceName" })}
                value={name}
                onChange={(event) => setName(event.target.value)}
            />
            <label className="mt-3 block text-xs font-semibold text-ink" htmlFor="style-profile-source-content">
                {intl.formatMessage({ id: "styleProfile.paste" })}
                <span className="ml-1 text-danger" aria-hidden="true">
                    *
                </span>
            </label>
            <TextareaField
                id="style-profile-source-content"
                required
                aria-required="true"
                aria-invalid={validationFailed && !content.trim()}
                className="mt-1 min-h-32"
                placeholder={intl.formatMessage({ id: "styleProfile.paste" })}
                value={content}
                onChange={(event) => setContent(event.target.value)}
            />
        </>
    );
}


function StyleSampleImportActions(
    {
        data,
        actions,
    }: {
        data: Pick<StyleProfileSourcesData, "pendingAction">;
        actions: Pick<StyleProfileSourcesActions, "onImport" | "onSubmit">;
    }
) {
    const { pendingAction } = data;
    const { onImport, onSubmit } = actions;
    const intl = useIntl();
    const upload = useRef<HTMLInputElement>(null);

    return (
        <div className="mt-3 flex gap-3">
            <input
                ref={upload}
                className="sr-only"
                type="file"
                accept=".txt,.md,text/plain,text/markdown"
                onChange={onImport}
            />
            <Button
                className="flex-1"
                variant="secondary"
                disabled={Boolean(pendingAction)}
                onClick={() => upload.current?.click()}
            >
                {intl.formatMessage({ id: "styleProfile.upload" })}
            </Button>
            <Button
                state={pendingAction === "add" ? "loading" : "default"}
                loadingLabel={intl.formatMessage({ id: "styleProfile.generatingSourceName" })}
                disabled={Boolean(pendingAction)}
                onClick={() => onSubmit()}
            >
                {intl.formatMessage({ id: "styleProfile.add" })}
            </Button>
        </div>
    );
}

