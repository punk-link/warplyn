import { useIntl } from "react-intl";
import { Field, Select, TextareaField, TextAction, Tooltip, IconButton } from "../ui/primitives.js";


export function ControlsPreview({ checked, setChecked }: { checked: boolean; setChecked: (value: boolean) => void }) {
    const intl = useIntl();

    return <section id="controls" className="rounded-panel border border-border bg-surface p-5">
        <h2 className="text-base font-semibold">{intl.formatMessage({ id: "preview.fieldsAndChoices" })}</h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <label className="grid gap-2 text-xs font-semibold">
                {intl.formatMessage({ id: "preview.articleTitle" })}
                <Field defaultValue="A useful idea" />
            </label>
            <label className="grid gap-2 text-xs font-semibold">
                {intl.formatMessage({ id: "preview.language" })}
                <Select defaultValue="en">
                    <option value="en">{intl.formatMessage({ id: "preview.english" })}</option>
                    <option value="es">{intl.formatMessage({ id: "preview.espaol" })}</option>
                </Select>
            </label>
            <label className="grid gap-2 text-xs font-semibold sm:col-span-2">
                {intl.formatMessage({ id: "preview.draftContent" })}
                <TextareaField defaultValue="A Draft checkpoint preserves work as you write." />
            </label>
            <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
                {intl.formatMessage({ id: "preview.keepRecoveryCheckpoints" })}
            </label>
            <div className="flex flex-wrap items-center gap-3">
                <TextAction link={{ href: "#feedback" }}>{intl.formatMessage({ id: "preview.learnAboutFeedback" })}</TextAction>
                <Tooltip content={intl.formatMessage({ id: "preview.recoveryStateIsSavedLocally" })}>
                    <IconButton label={intl.formatMessage({ id: "preview.help" })}>?</IconButton>
                </Tooltip>
            </div>
        </div>
    </section>;
}

