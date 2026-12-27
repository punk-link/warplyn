import type { TransportEvaluation } from "./transport-evaluation.js";


export const transportEvaluations: readonly TransportEvaluation[] = [
    {
        transport: "http",
        operation: "style-corpus.manage"
    },
    {
        transport: "electron",
        operation: "style-corpus.manage"
    },
    {
        transport: "stream",
        operation: "style-review.run"
    },
    {
        transport: "stream",
        operation: "proposal.generate"
    },
    {
        transport: "stream",
        operation: "fact-check.run"
    },
    {
        transport: "stream",
        operation: "translation.prepare"
    },
    {
        transport: "http",
        operation: "article.rename"
    },
    {
        transport: "http",
        operation: "article.language.change"
    },
    {
        transport: "http",
        operation: "article.publishing-profile.assign"
    },
    {
        transport: "http",
        operation: "translation.reject"
    },
    {
        transport: "http",
        operation: "assistant.reply-apply"
    },
    {
        transport: "http",
        operation: "fact-check.claim-selection"
    },
    {
        transport: "http",
        operation: "revision.restore"
    },
    {
        transport: "electron",
        operation: "article.rename"
    },
    {
        transport: "electron",
        operation: "article.language.change"
    },
    {
        transport: "electron",
        operation: "article.publishing-profile.assign"
    },
    {
        transport: "electron",
        operation: "translation.reject"
    },
    {
        transport: "electron",
        operation: "assistant.reply-apply"
    },
    {
        transport: "electron",
        operation: "fact-check.claim-selection"
    },
    {
        transport: "electron",
        outsideAssistantAuthority: "desktop lifecycle and transport dispatch"
    },
];
