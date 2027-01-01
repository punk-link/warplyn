import { AI_PROVIDER } from "@skladno/shared";
import { MockLanguageModelV3 } from "ai/test";

import { AiSdkAssistantActionIntentVerifier } from "../../src/infrastructure/assistant/ai-sdk-assistant-action-intent-verifier.js";
import { ArticleTitleGenerator } from "../../src/infrastructure/editorial/adapters/metadata/article-title-generator.js";
import { AiSdkStructuredModelExecutor } from "../../src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.js";
import { AiSdkProposalSummaryGeneratorAdapter } from "../../src/infrastructure/editorial/adapters/metadata/ai-sdk-proposal-summary-generator-adapter.js";
import {
    AiSdkRevisionDescriptionGeneratorAdapter,
} from "../../src/infrastructure/editorial/adapters/metadata/ai-sdk-revision-description-generator-adapter.js";
import { getSupportingTextProviderOptions } from "../../src/infrastructure/model-execution/providers/ai-sdk-provider.js";
import { generated, projectCall } from "../effective-model-call-fixture-utils.js";


export async function captureIntentCalls() {
    const model = new MockLanguageModelV3(
        {
            doGenerate: [generated('{"authorized":true}'), generated('{"authorized":true}'), generated('{"authorized":true,"arguments":[]}')],
        }
    );
    const providerOptions = getSupportingTextProviderOptions(AI_PROVIDER.OPENAI, "medium");
    const verifier = new AiSdkAssistantActionIntentVerifier(model, providerOptions);
    const signal = new AbortController().signal;
    await verifier.verify(
        "Apply that edit to the selection.",
        "apply_article_edit",
        { target: "selection" },
        signal,
        [{ role: "assistant", content: "I can simplify the selected sentence." }]
    );
    await verifier.verifyReplacement("Apply that edit.", "Synthetic original sentence.", "Synthetic replacement sentence.", "selection", signal);
    await verifier.verifyCapability("Summarize the current Article.", "inspect_article", {}, signal);

    return model.doGenerateCalls.map(projectCall);
}


export async function captureSupportingCalls() {
    return {
        ...await captureTitleCalls(),
        revisionDescription: await captureRevisionDescription(),
        proposalSummary: await captureProposalSummary(),
    };
}


async function captureTitleCalls() {
    const providerOptions = getSupportingTextProviderOptions(AI_PROVIDER.OPENAI, "medium");
    const signal = new AbortController().signal;
    const titleModel = new MockLanguageModelV3(
        {
            doGenerate: [
                generated('{"suggestions":["Huertos cercanos","Cultivar en comunidad","Un jardín compartido"]}'),
                generated('{"suggestions":["Un huerto para el barrio","La primera cosecha","Sembrar en comunidad"]}'),
                generated('{"suggestions":["¿Quién cuida el huerto?","¿Qué sembraríamos juntos?","¿Cómo compartir la cosecha?"]}'),
                generated('{"title":"Huertos comunitarios","confident":true}'),
            ],
        }
    );

    const titleGenerator = new ArticleTitleGenerator(new AiSdkStructuredModelExecutor(titleModel, providerOptions));
    const alternativesInput = titleAlternativesInput();
    await titleGenerator.alternatives({ ...alternativesInput, kind: "title" }, signal);
    await titleGenerator.alternatives({ ...alternativesInput, kind: "opening" }, signal);
    await titleGenerator.alternatives({ ...alternativesInput, kind: "discussion" }, signal);
    await titleGenerator.generate("Synthetic community garden writing.", signal, "es");

    return {
        alternatives: titleModel.doGenerateCalls.slice(0, 3).map(projectCall),
        titleGeneration: titleModel.doGenerateCalls.slice(3).map(projectCall),
    };
}


function titleAlternativesInput() {
    return {
        baseRevisionId: "revision-synthetic",
        content: "Synthetic community garden writing.",
        title: "Synthetic title",
        language: "es",
        style: {
            globalRules: "Prefer concrete verbs.",
            articleRules: "Keep this Article's title literal.",
            learnedTraits: ["Conversational"],
            phrasesToAvoid: ["in conclusion"],
            confidence: "low",
        },
        authorInstructions: "Use the vocabulary of the local community.",
    };
}


async function captureRevisionDescription() {
    const providerOptions = getSupportingTextProviderOptions(AI_PROVIDER.OPENAI, "medium");
    const signal = new AbortController().signal;
    const revisionModel = new MockLanguageModelV3({ doGenerate: generated("Ajusta el término principal.") });
    await new AiSdkRevisionDescriptionGeneratorAdapter(revisionModel, providerOptions).generate(
        "Introducción sintética. El huerto abrió pronto.",
        "Introducción sintética. El jardín abrió pronto.",
        "es",
        signal
    );

    return revisionModel.doGenerateCalls.map(projectCall);
}


async function captureProposalSummary() {
    const providerOptions = getSupportingTextProviderOptions(AI_PROVIDER.OPENAI, "medium");
    const signal = new AbortController().signal;
    const summaryModel = new MockLanguageModelV3(
        {
            doGenerate: generated('{"summaries":[{"changeId":"change-synthetic","summary":"Aclara la afirmación principal."}]}'),
        }
    );

    await new AiSdkProposalSummaryGeneratorAdapter(summaryModel, providerOptions).summarize(
        [
            { id: "change-synthetic", baseStart: 0, baseEnd: 1, baseLines: ["Synthetic original."], proposalLines: ["Synthetic revision."] },
        ],
        "es",
        signal
    );

    return summaryModel.doGenerateCalls.map(projectCall);
}
