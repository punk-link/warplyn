import { NARROW_NO_BREAK_SPACE, NO_BREAK_SPACE } from "../../text/unicode-characters.js";
import type { TypographyDefinition, TypographyIssue, TypographyRule } from "../contracts/typography.js";
import { typographyLimits } from "../contracts/typography-limits.js";


function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}


function isText(value: unknown, limit: number = typographyLimits.maxTextLength): value is string {
    return typeof value === "string" && value.trim().length > 0 && value.length <= limit;
}


function isQuoteForm(value: unknown): boolean {
    if (value === "curly" || value === "guillemets" || value === "straight")
        return true;

    const mark = /^[“”„‟‘’‚‛«»‹›「」『』"']$/u;
    return isRecord(value) && typeof value.open === "string" && typeof value.close === "string" &&
        mark.test(value.open) && mark.test(value.close) &&
        (value.space === undefined || value.space === " " || value.space === NO_BREAK_SPACE || value.space === NARROW_NO_BREAK_SPACE);
}


function isPunctuation(value: unknown, allowEmpty = false): value is string {
    if (typeof value !== "string" || value.length > typographyLimits.maxPunctuationLength || (!allowEmpty && value.length === 0))
        return false;

    const punctuationPattern = /^[\p{P}\p{Zs}]*$/u;
    const punctuationPattern2 = /[`*_#[\]<>\\/]/u;

    return punctuationPattern.test(value) && !punctuationPattern2.test(value);
}


function isDefinition(value: unknown): value is TypographyDefinition {
    if (!isRecord(value))
        return false;

    switch (value.kind) {
        case "quotes":
            return isQuoteForm(value.outer) && isQuoteForm(value.nested);
        case "punctuation-space":
            return isPunctuationMarks(value.marks) &&
                isPunctuationSpacing(value.before);
        case "dash":
            return (value.mark === "—" || value.mark === "–") && (value.spacing === "space" || value.spacing === "none");
        case "ellipsis":
            return value.form === "…" || value.form === "...";
        case "nonbreaking-space":
            return isNonbreakingDefinition(value);
        case "horizontal-space":
            return true;
        case "literal":
            return isPunctuation(value.source) && isPunctuation(value.replacement, true) && value.source !== value.replacement;
        case "contextual":
            return isText(value.instruction, typographyLimits.maxInstructionLength);
        default:
            return false;
    }
}


function isPunctuationSpacing(value: unknown): boolean {
    return value === "" || value === " " || value === NO_BREAK_SPACE || value === NARROW_NO_BREAK_SPACE;
}


function isNonbreakingDefinition(value: Record<string, unknown>): boolean {
    const whitespacePattern = /\s/u;
    return isText(value.left, typographyLimits.maxTokenLength) && isText(value.right, typographyLimits.maxTokenLength) &&
        !whitespacePattern.test(value.left + value.right) &&
        (value.space === NO_BREAK_SPACE || value.space === NARROW_NO_BREAK_SPACE);
}


function isPunctuationMarks(value: unknown): boolean {
    const supportedMarks = /^[;:!?،؛؟]{1,8}$/u;
    return typeof value === "string" && supportedMarks.test(value);
}


export function isTypographyRule(value: unknown): value is TypographyRule {
    const punctuationPattern = /^[\w-]+$/u;
    return isRecord(value) && isText(value.id, typographyLimits.maxRuleIdLength) && punctuationPattern.test(value.id) && isDefinition(value.definition);
}


function conflicts(left: TypographyDefinition, right: TypographyDefinition): boolean {
    if (left.kind === "contextual" || right.kind === "contextual")
        return false;

    if (left.kind === "literal" || right.kind === "literal")
        return literalPairConflicts(left, right);

    if (left.kind === "nonbreaking-space" && right.kind === "nonbreaking-space")
        return left.left === right.left && left.right === right.right;

    if (left.kind === "punctuation-space" && right.kind === "punctuation-space")
        return Array.from(left.marks).some((mark) => right.marks.includes(mark));

    return left.kind === right.kind;
}


function literalPairConflicts(left: TypographyDefinition, right: TypographyDefinition): boolean {
    if (left.kind === "literal" && right.kind === "literal")
        return literalDefinitionsOverlap(left, right);

    if (left.kind === "literal")
        return literalConflicts(left, right);

    if (right.kind === "literal")
        return literalConflicts(right, left);

    return false;
}


function literalDefinitionsOverlap(
    left: Extract<TypographyDefinition, { kind: "literal" }>,
    right: Extract<TypographyDefinition, { kind: "literal" }>
): boolean {
    return left.source.includes(right.source) || right.source.includes(left.source) ||
        left.replacement.includes(right.source) || right.replacement.includes(left.source);
}


function literalConflicts(literal: Extract<TypographyDefinition, { kind: "literal" }>, other: TypographyDefinition): boolean {
    const text = literal.source + literal.replacement;
    const quoteMarks = /["'“”„‟‘’‚‛«»‹›「」『』]/u;
    const dashMarks = /[-–—]/u;
    const ellipsisMarks = /[.…]/u;
    const repeatedSpaces = / {2,}/u;
    const spacesOnly = /^ +$/u;
    const horizontalSpaces = new RegExp(`[ ${NO_BREAK_SPACE}${NARROW_NO_BREAK_SPACE}]`, "u");
    switch (other.kind) {
        case "quotes":
            return quoteMarks.test(text);
        case "punctuation-space":
            return Array.from(other.marks).some((mark) => text.includes(mark));
        case "dash":
            return dashMarks.test(text);
        case "ellipsis":
            return ellipsisMarks.test(text);
        case "horizontal-space":
            return repeatedSpaces.test(literal.replacement) || spacesOnly.test(literal.source);
        case "nonbreaking-space":
            return horizontalSpaces.test(text);
        default:
            return false;
    }
}


export function typographyIssues(value: unknown): TypographyIssue[] {
    if (!Array.isArray(value) || value.length > typographyLimits.maxRules)
        return [{ index: 0, reason: "limit" }];

    const issues: TypographyIssue[] = [];
    const rules: TypographyRule[] = [];
    value.forEach(
        (candidate: unknown, index: number) => {
            if (!isTypographyRule(candidate)) {
                issues.push({ index, reason: "invalid" });
                return;
            }

            if (candidate.definition.kind === "literal" && candidate.definition.replacement.includes(candidate.definition.source))
                issues.push({ index, reason: "conflict" });

            if (rules.some((rule) => rule.id === candidate.id || JSON.stringify(rule.definition) === JSON.stringify(candidate.definition)))
                issues.push({ index, reason: "duplicate" });
            else if (rules.some((rule) => conflicts(rule.definition, candidate.definition)))
                issues.push({ index, reason: "conflict" });

            rules.push(candidate);
        }
    );

    return issues;
}


export function isTypographyRules(value: unknown): value is TypographyRule[] {
    return typographyIssues(value).length === 0;
}
