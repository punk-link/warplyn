import conditionalBraces from "./conditional-braces.mjs";
import namedRegex from "./named-regex.mjs";
import noUntranslatedUiCopy from "./no-untranslated-ui-copy.mjs";
import noProductionIntlProvider from "./no-production-intl-provider.mjs";
import noAccessibleLabelSelector from "./no-accessible-label-selector.mjs";
import switchCaseBodyNewline from "./switch-case-body-newline.mjs";
import twoBlankLinesBetweenDeclarations from "./two-blank-lines-between-declarations.mjs";
import blankLineBeforeReturn from "./blank-line-before-return.mjs";
import multilineListLayout from "./multiline-list-layout.mjs";
import noInlineReturnedConstructor from "./no-inline-returned-constructor.mjs";
import maxInterfaceMethods from "./max-interface-methods.mjs";
import consistentBranchObjectLayout from "./consistent-branch-object-layout.mjs";
import multilineManyJsxAttributes from "./multiline-many-jsx-attributes.mjs";
import multilineJsxOpeningTag from "./multiline-jsx-opening-tag.mjs";
import multilineLongStrings from "./multiline-long-strings.mjs";
import maxDataProperties from "./max-data-properties.mjs";
import namedUnicodeCharacters from "./named-unicode-characters.mjs";
import noBehaviorComments from "./no-behavior-comments.mjs";
import sqlQueryLayout from "./sql-query-layout.mjs";
import noHardcodedModelProse from "./no-hardcoded-model-prose.mjs";
import noInlinePolicyLimits from "./no-inline-policy-limits.mjs";


export default {
    rules: {
        "no-inline-policy-limits": noInlinePolicyLimits,
        "no-hardcoded-model-prose": noHardcodedModelProse,
        "multiline-list-layout": multilineListLayout,
        "no-inline-returned-constructor": noInlineReturnedConstructor,
        "max-interface-methods": maxInterfaceMethods,
        "blank-line-before-return": blankLineBeforeReturn,
        "consistent-branch-object-layout": consistentBranchObjectLayout,
        "max-data-properties": maxDataProperties,
        "conditional-braces": conditionalBraces,
        "no-accessible-label-selector": noAccessibleLabelSelector,
        "no-behavior-comments": noBehaviorComments,
        "no-production-intl-provider": noProductionIntlProvider,
        "named-regex": namedRegex,
        "no-untranslated-ui-copy": noUntranslatedUiCopy,
        "multiline-long-strings": multilineLongStrings,
        "multiline-many-jsx-attributes": multilineManyJsxAttributes,
        "multiline-jsx-opening-tag": multilineJsxOpeningTag,
        "named-unicode-characters": namedUnicodeCharacters,
        "sql-query-layout": sqlQueryLayout,
        "switch-case-body-newline": switchCaseBodyNewline,
        "two-blank-lines-between-declarations": twoBlankLinesBetweenDeclarations,
    },
};
