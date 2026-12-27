import { NARROW_NO_BREAK_SPACE, NO_BREAK_SPACE, type TypographyDefinition } from "@skladno/shared";
import { useIntl } from "react-intl";
import { Field, Select, TextareaField } from "../../../../ui/primitives.js";
import { TypographyQuoteFields } from "./TypographyQuoteFields.js";


export function TypographyRuleFields(
    {
        definition,
        change,
    }: {
        definition: TypographyDefinition;
        change: (next: TypographyDefinition) => void;
    }
) {
    switch (definition.kind) {
        case "quotes":
            return <TypographyQuoteFields definition={definition} change={change} />;
        case "punctuation-space":
            return <TypographyPunctuationSpaceFields definition={definition} change={change} />;
        case "dash":
            return <TypographyDashFields definition={definition} change={change} />;
        case "ellipsis":
            return <TypographyEllipsisFields definition={definition} change={change} />;
        case "nonbreaking-space":
            return <TypographyNonbreakingSpaceFields definition={definition} change={change} />;
        case "literal":
            return <TypographyLiteralFields definition={definition} change={change} />;
        case "contextual":
            return <TypographyContextualFields definition={definition} change={change} />;
        case "horizontal-space":
            return <TypographyHorizontalSpaceFields />;
    }
}


function TypographyPunctuationSpaceFields(
    {
        definition,
        change,
    }: {
        definition: Extract<TypographyDefinition, { kind: "punctuation-space" }>;
        change: (next: TypographyDefinition) => void;
    }
) {
    const intl = useIntl();
    return (
        <div className="grid gap-2 sm:grid-cols-2">
            <label className="field-label">
                {intl.formatMessage({ id: "typography.punctuationMarks" })}
                <Field
                    value={definition.marks}
                    maxLength={8}
                    onChange={(event) => change({ ...definition, marks: event.target.value })}
                />
            </label>
            <label className="field-label">
                {intl.formatMessage({ id: "typography.spaceBefore" })}
                <Select
                    value={definition.before}
                    onChange={(event) => {
                        const before = event.target.value;
                        if (
                            before === "" ||
                            before === " " ||
                            before === NO_BREAK_SPACE ||
                            before === NARROW_NO_BREAK_SPACE
                        )
                            change({ ...definition, before });
                    }}
                >
                    <option value="">{intl.formatMessage({ id: "typography.withoutSpaces" })}</option>
                    <option value=" ">{intl.formatMessage({ id: "typography.ordinarySpace" })}</option>
                    <option value={NO_BREAK_SPACE}>{intl.formatMessage({ id: "typography.nbsp" })}</option>
                    <option value={NARROW_NO_BREAK_SPACE}>{intl.formatMessage({ id: "typography.narrowNbsp" })}</option>
                </Select>
            </label>
        </div>
    );
}


function TypographyDashFields(
    {
        definition,
        change,
    }: {
        definition: Extract<TypographyDefinition, { kind: "dash" }>;
        change: (next: TypographyDefinition) => void;
    }
) {
    const intl = useIntl();
    return (
        <div className="grid gap-2 sm:grid-cols-2">
            <label className="field-label">
                {intl.formatMessage({ id: "typography.mark" })}
                <Select
                    value={definition.mark}
                    onChange={(event) => change({ ...definition, mark: event.target.value === "–" ? "–" : "—" })}
                >
                    <option value="—">—</option>
                    <option value="–">–</option>
                </Select>
            </label>
            <label className="field-label">
                {intl.formatMessage({ id: "typography.spacing" })}
                <Select
                    value={definition.spacing}
                    onChange={(event) =>
                        change({ ...definition, spacing: event.target.value === "none" ? "none" : "space" })
                    }
                >
                    <option value="space">{intl.formatMessage({ id: "typography.withSpaces" })}</option>
                    <option value="none">{intl.formatMessage({ id: "typography.withoutSpaces" })}</option>
                </Select>
            </label>
        </div>
    );
}


function TypographyEllipsisFields(
    {
        definition,
        change,
    }: {
        definition: Extract<TypographyDefinition, { kind: "ellipsis" }>;
        change: (next: TypographyDefinition) => void;
    }
) {
    const intl = useIntl();
    return (
        <label className="field-label">
            {intl.formatMessage({ id: "typography.mark" })}
            <Select
                value={definition.form}
                onChange={(event) => change({ ...definition, form: event.target.value === "..." ? "..." : "…" })}
            >
                <option value="…">{intl.formatMessage({ id: "typography.ellipsisSingle" })}</option>
                <option value="...">{intl.formatMessage({ id: "typography.ellipsisThree" })}</option>
            </Select>
        </label>
    );
}


function TypographyNonbreakingSpaceFields(
    {
        definition,
        change,
    }: {
        definition: Extract<TypographyDefinition, { kind: "nonbreaking-space" }>;
        change: (next: TypographyDefinition) => void;
    }
) {
    const intl = useIntl();
    return (
        <div className="grid gap-2 lg:grid-cols-3">
            <label className="field-label">
                {intl.formatMessage({ id: "typography.left" })}
                <Field
                    value={definition.left}
                    maxLength={40}
                    onChange={(event) => change({ ...definition, left: event.target.value })}
                />
            </label>
            <label className="field-label">
                {intl.formatMessage({ id: "typography.right" })}
                <Field
                    value={definition.right}
                    maxLength={40}
                    onChange={(event) => change({ ...definition, right: event.target.value })}
                />
            </label>
            <label className="field-label">
                {intl.formatMessage({ id: "typography.spacing" })}
                <Select
                    value={definition.space}
                    onChange={(event) =>
                        change(
                            {
                                ...definition,
                                space:
                                event.target.value === NARROW_NO_BREAK_SPACE ? NARROW_NO_BREAK_SPACE : NO_BREAK_SPACE,
                            }
                        )
                    }
                >
                    <option value={NO_BREAK_SPACE}>{intl.formatMessage({ id: "typography.nbsp" })}</option>
                    <option value={NARROW_NO_BREAK_SPACE}>{intl.formatMessage({ id: "typography.narrowNbsp" })}</option>
                </Select>
            </label>
        </div>
    );
}


function TypographyLiteralFields(
    {
        definition,
        change,
    }: {
        definition: Extract<TypographyDefinition, { kind: "literal" }>;
        change: (next: TypographyDefinition) => void;
    }
) {
    const intl = useIntl();
    return (
        <div className="grid gap-2 sm:grid-cols-2">
            <label className="field-label">
                {intl.formatMessage({ id: "typography.source" })}
                <Field
                    value={definition.source}
                    maxLength={30}
                    onChange={(event) => change({ ...definition, source: event.target.value })}
                />
            </label>
            <label className="field-label">
                {intl.formatMessage({ id: "typography.replacement" })}
                <Field
                    value={definition.replacement}
                    maxLength={30}
                    onChange={(event) => change({ ...definition, replacement: event.target.value })}
                />
            </label>
        </div>
    );
}


function TypographyContextualFields(
    {
        definition,
        change,
    }: {
        definition: Extract<TypographyDefinition, { kind: "contextual" }>;
        change: (next: TypographyDefinition) => void;
    }
) {
    const intl = useIntl();
    return (
        <label className="field-label">
            {intl.formatMessage({ id: "typography.instruction" })}
            <TextareaField
                value={definition.instruction}
                maxLength={1000}
                onChange={(event) => change({ ...definition, instruction: event.target.value })}
            />
        </label>
    );
}


function TypographyHorizontalSpaceFields() {
    const intl = useIntl();
    return <p className="text-xs text-muted">{intl.formatMessage({ id: "typography.horizontalHint" })}</p>;
}
