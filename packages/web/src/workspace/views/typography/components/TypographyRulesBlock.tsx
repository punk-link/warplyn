import { typographyLimits, type TypographyRule } from "@skladno/shared";
import { useId } from "react";
import { useIntl } from "react-intl";
import { Banner, Button } from "../../../../ui/primitives.js";
import { useTypographyRuleEditor } from "../hooks/use-typography-rule-editor.js";
import { useTypographyRuleFocus } from "../hooks/use-typography-rule-focus.js";
import { TypographyRuleRow } from "./TypographyRuleRow.js";

const emptyRules: TypographyRule[] = [];


export function TypographyRulesBlock(
    { rules = emptyRules, save, check, busy = false, checkDisabled = false, sources, savedMessage, saveHint }: {
        rules?: TypographyRule[];
        save: (rules: TypographyRule[]) => Promise<void>;
        check: () => Promise<void>;
        busy?: boolean;
        checkDisabled?: boolean;
        sources?: import("@skladno/shared").TypographyCapture["sources"];
        savedMessage?: import("../../../../i18n/messages.js").MessageId;
        saveHint?: import("../../../../i18n/messages.js").MessageId;
    }
) {
    const intl = useIntl();
    const headingId = useId();
    const helpId = useId();
    const editor = useTypographyRuleEditor(rules, save);
    const focus = useTypographyRuleFocus(editor.state, editor.draft.length);
    const pending = busy || editor.state === "saving";

    return (
        <section ref={focus.container} className="mb-7" aria-labelledby={headingId}>
            <TypographyRuleHeading id={headingId} />
            <div className="border-l border-border-strong pl-4">
                <p id={helpId} className="mb-3 text-xs text-muted">
                    {intl.formatMessage({ id: saveHint ?? "typography.saveHint" })}
                </p>
                {!editor.draft.length && <p className="mb-3 text-sm text-muted">{intl.formatMessage({ id: "typography.empty" })}</p>}
                <TypographyRuleList
                    editor={editor}
                    focus={focus}
                    rules={rules}
                    sources={sources}
                    pending={pending} />
                <div className="mt-6 flex flex-wrap gap-2">
                    <TypographySaveActions
                        editor={editor}
                        focus={focus}
                        pending={pending}
                        helpId={helpId} />
                    <TypographyCheckAction
                        editor={editor}
                        rules={rules}
                        pending={pending}
                        disabled={checkDisabled}
                        check={check} />
                </div>
                <TypographySaveFeedback editor={editor} savedMessage={savedMessage} />
            </div>
        </section>
    );
}


type RuleEditor = ReturnType<typeof useTypographyRuleEditor>;
type RuleFocus = ReturnType<typeof useTypographyRuleFocus>;


function TypographyRuleHeading({ id }: { id: string }) {
    const intl = useIntl();
    return <h3 id={id} className="mb-3 text-base font-semibold">{intl.formatMessage({ id: "typography.title" })}</h3>;
}


function TypographyRuleList(
    { editor, focus, rules, sources, pending }: {
        editor: RuleEditor;
        focus: RuleFocus;
        rules: TypographyRule[];
        sources?: import("@skladno/shared").TypographyCapture["sources"];
        pending: boolean;
    }
) {
    return editor.draft.length > 0 && (
        <ul className="divide-y divide-border border-y border-border">
            {editor.draft.map(
                (rule, index) => (
                    <TypographyRuleRow
                        key={rule.id}
                        rule={rule}
                        source={sources?.[rule.id]}
                        number={index + 1}
                        editing={editor.editingId === rule.id}
                        pending={pending}
                        unsaved={JSON.stringify(rule) !== JSON.stringify(rules.find((saved) => saved.id === rule.id))}
                        issue={editor.validation.issues.find((issue) => issue.index === index)?.reason}
                        change={(definition) => editor.change(rule.id, definition)}
                        toggle={() => editor.toggle(rule.id)}
                        remove={() => {
                            editor.remove(rule.id);
                            focus.addButton.current?.focus();
                        }}
                    />
                )
            )}
        </ul>
    );
}


function TypographySaveActions(
    { editor, focus, pending, helpId }: {
        editor: RuleEditor; focus: RuleFocus; pending: boolean; helpId: string;
    }
) {
    const intl = useIntl();
    return (
        <>
            <Button
                ref={focus.addButton}
                variant="quiet"
                disabled={pending || editor.draft.length >= typographyLimits.maxRules}
                onClick={() => {
                    focus.focusAdded.current = true;
                    editor.add();
                }}
            >
                {intl.formatMessage({ id: "typography.add" })}
            </Button>
            <Button
                ref={focus.saveButton}
                variant="primary"
                state={editor.state === "saving" ? "loading" : "default"}
                disabled={pending || editor.validation.issues.length > 0}
                aria-describedby={helpId}
                onClick={() => void editor.submit()}
            >
                {intl.formatMessage({ id: "typography.save" })}
            </Button>
        </>
    );
}


function TypographyCheckAction(
    { editor, rules, pending, disabled: checkDisabled, check }: {
        editor: RuleEditor; rules: TypographyRule[]; pending: boolean; disabled: boolean; check: () => Promise<void>;
    }
) {
    const intl = useIntl();
    return (
        <Button
            variant="quiet"
            disabled={pending || checkDisabled || editor.validation.dirty || !rules.some((rule) => rule.definition.kind !== "contextual")}
            onClick={() => void check()}
        >
            {intl.formatMessage({ id: "typography.check" })}
        </Button>
    );
}


function TypographySaveFeedback(
    { editor, savedMessage }: {
        editor: RuleEditor; savedMessage?: import("../../../../i18n/messages.js").MessageId;
    }
) {
    const intl = useIntl();
    let statusMessage: import("../../../../i18n/messages.js").MessageId = "typography.localHint";
    if (editor.validation.dirty)
        statusMessage = "styleProfile.rulesUnsaved";
    else if (editor.state === "saved")
        statusMessage = savedMessage ?? "typography.saved";

    return <>
        <p className="mt-2 text-xs text-muted" role="status">
            {intl.formatMessage({ id: statusMessage })}
        </p>
        {editor.state === "error" && (
            <Banner tone="error" role="alert">
                {intl.formatMessage({ id: "typography.saveFailed" })}
            </Banner>
        )}
    </>;
}
