# Model call inventory

This inventory records the production model-call boundary across Assistant, Editorial and shared model execution. Update it when adding or moving a production model call. The synthetic request fixtures live in `packages/server/test-support/effective-model-call-instruction-fixtures.json`; their test invokes the current builders and compares the SDK-bound message roles, exact text, order, structured response schemas, provider tools, and active tools.

The lint gate compares these registered sites and model-adapter packages with imports and invocation expressions in every production server source file. It detects direct AI SDK generation functions, `Agent.generate`/`Agent.stream` calls on instances created from the SDK or its agent factory, and low-level model `do*` calls; it also handles aliased, dynamic, and CommonJS SDK imports. It fails on a new or stale entry and requires each site to map to a captured instruction fixture. The Assistant request fixtures run the production application capability loop with synthetic SQLite state and capture the SDK-bound requests for an unscoped chat, Article discovery/read, prepared translations, and a selection-scoped Proposal.

### Registered model adapter packages

<!-- model-call-packages:start -->
`@ai-sdk/anthropic`
`@ai-sdk/deepseek`
`@ai-sdk/google`
`@ai-sdk/openai`
`@ai-sdk/openai-compatible`
`@ai-sdk/xai`
`ai`
<!-- model-call-packages:end -->

### Registered model invocation sites

<!-- model-call-sites:start -->
`packages/server/src/infrastructure/assistant/ai-sdk-assistant-executor.ts#AiSdkAssistantExecutor.stream:ToolLoopAgent.stream[1]`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-model-stream-executor.ts#AiSdkModelStreamExecutor.stream:streamText[1]`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts#AiSdkStructuredModelExecutor.generate:generateText[1]`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-request-executor.ts#AiSdkStructuredRequestExecutor.generate:generateText[1]`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.ts#AiSdkTextModelExecutor.generate:generateText[1]`
<!-- model-call-sites:end -->

### Registered instruction assets

Every static model instruction is registered by ID and mapped to at least one synthetic request fixture. `instructions:test` checks that this mapping covers the registration exactly and references existing fixture groups.

<!-- model-instruction-assets:start -->
`assistant.routing` => `assistantRouting`
`assistant.source-authority` => `assistantRouting, assistantChat, editorial, factCheck, intent, supporting`
`assistant.writing-fidelity` => `assistantRouting, assistantChat, editorial, factCheck, intent, supporting`
`assistant.capability-intent` => `intent`
`assistant.chat.selection-context` => `assistantChat`
`assistant.chat.article-unread` => `assistantChat`
`assistant.chat.no-article` => `assistantChat`
`assistant.chat.reply` => `assistantChat`
`assistant.action-intent` => `intent`
`assistant.replacement-intent` => `intent`
`assistant.selection-context-policy` => `assistantRouting, assistantChat, editorial`
`editorial.output-contract` => `editorial`
`editorial.guidance-authority` => `editorial`
`editorial.output-selected-passage` => `editorial`
`editorial.narrative-output-article` => `editorial`
`editorial.replacement-output-article` => `editorial`
`editorial.talking-points-user` => `editorial`
`editorial.narrative-draft-user` => `editorial`
`editorial.narrative-size-guidance` => `editorial`
`editorial.narrative-selection-size-guidance` => `editorial`
`editorial.article-title-context` => `editorial`
`editorial.style-review-user` => `editorial`
`editorial.translation-policy` => `editorial`
`editorial.translation-typography-rules` => `editorial`
`editorial.translation-global-rules` => `editorial`
`editorial.translation-learned-traits` => `editorial`
`editorial.translation-phrases-to-avoid` => `editorial`
`editorial.translation-article-rules` => `editorial`
`editorial.translation-user` => `editorial`
`editorial.flow-revision-system` => `editorial`
`editorial.flow-revision-user` => `editorial`
`editorial.replacement-user` => `editorial`
`fact-check.claim-extraction-user` => `factCheck`
`fact-check.native-research-user` => `factCheck`
`fact-check.openai-research-user` => `factCheck`
`fact-check.sourced-evidence-user` => `factCheck`
`fact-check.openai-evidence-user` => `factCheck`
`fact-check.claim-matching-system` => `factCheck`
`supporting.alternative-common` => `supporting`
`supporting.alternative-title` => `supporting`
`supporting.alternative-opening` => `supporting`
`supporting.alternative-discussion` => `supporting`
`supporting.generated-title` => `supporting`
`supporting.revision-description` => `supporting`
`supporting.proposal-summary` => `supporting`
`assistant.request` => `assistantRouting, assistantChat`
`assistant.selected-context` => `assistantRouting, assistantChat`
`assistant.article-context` => `assistantRouting, assistantChat`
`assistant.unknown-skill` => `assistantRouting`
`editorial.schema-proposal` => `editorial`
`editorial.schema-translation` => `editorial`
`editorial.schema-title` => `editorial`
`assistant.skill-execution` => `assistantRouting`
`assistant.target-language` => `assistantRouting`
`assistant.edit-mode` => `assistantRouting`
`assistant.edit-context` => `assistantRouting, assistantChat`
`assistant.direct-edit` => `assistantRouting`
`assistant.tool.get-author-skill` => `assistantRouting`
`assistant.tool.list-author-skill-revisions` => `assistantRouting`
`assistant.tool.read-author-skill-revision` => `assistantRouting`
`assistant.tool.create-author-skill` => `assistantRouting`
`assistant.tool.update-author-skill` => `assistantRouting`
`assistant.tool.restore-author-skill` => `assistantRouting`
`assistant.tool.delete-author-skill` => `assistantRouting`
`assistant.tool.read-selection` => `assistantRouting`
`assistant.tool.find-capabilities` => `assistantRouting`
`assistant.tool.load-skill` => `assistantRouting`
`assistant.tool.generate-alternatives` => `assistantRouting`
`editorial.unspecified` => `editorial`
`editorial.no-contextual-rules` => `editorial`
`editorial.no-rules` => `editorial`
`editorial.author-guidance` => `editorial`
`editorial.no-author-guidance` => `editorial`
`editorial.no-source` => `editorial`
`editorial.no-article` => `editorial`
`editorial.article-content-label` => `editorial`
`editorial.article-selection-label` => `editorial`
`editorial.author-message-label` => `editorial`
`editorial.current-article-label` => `editorial`
<!-- model-instruction-assets:end -->

### Model invocation fixture coverage

Each production call site maps to one or more nonempty arrays in the generated request fixture. The lint gate rejects missing and stale mappings or paths without captured requests; the fixture test regenerates requests through production builders and compares them with the checked-in snapshot.

<!-- model-call-fixtures:start -->
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts#AiSdkStructuredModelExecutor.generate:generateText[1] => supporting.alternatives`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts#AiSdkStructuredModelExecutor.generate:generateText[1] => supporting.titleGeneration`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts#AiSdkStructuredModelExecutor.generate:generateText[1] => intent`
`packages/server/src/infrastructure/assistant/ai-sdk-assistant-executor.ts#AiSdkAssistantExecutor.stream:ToolLoopAgent.stream[1] => assistantCapabilityContracts.no-tool`
`packages/server/src/infrastructure/assistant/ai-sdk-assistant-executor.ts#AiSdkAssistantExecutor.stream:ToolLoopAgent.stream[1] => assistantCapabilityContracts.discover-article`
`packages/server/src/infrastructure/assistant/ai-sdk-assistant-executor.ts#AiSdkAssistantExecutor.stream:ToolLoopAgent.stream[1] => assistantCapabilityContracts.prepared-translations`
`packages/server/src/infrastructure/assistant/ai-sdk-assistant-executor.ts#AiSdkAssistantExecutor.stream:ToolLoopAgent.stream[1] => assistantCapabilityContracts.selection-proposal`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts#AiSdkStructuredModelExecutor.generate:generateText[1] => supporting.proposalSummary`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.ts#AiSdkTextModelExecutor.generate:generateText[1] => supporting.revisionDescription`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts#AiSdkStructuredModelExecutor.generate:generateText[1] => factCheck.sourcedProvider`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.ts#AiSdkTextModelExecutor.generate:generateText[1] => factCheck.nativeProviderResearch.anthropic`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.ts#AiSdkTextModelExecutor.generate:generateText[1] => factCheck.nativeProviderResearch.google`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.ts#AiSdkTextModelExecutor.generate:generateText[1] => factCheck.nativeProviderResearch.xai`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts#AiSdkStructuredModelExecutor.generate:generateText[1] => factCheck.openAiProvider`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-text-model-executor.ts#AiSdkTextModelExecutor.generate:generateText[1] => factCheck.openAiProvider`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-model-stream-executor.ts#AiSdkModelStreamExecutor.stream:streamText[1] => editorial.proposalSelection`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-request-executor.ts#AiSdkStructuredRequestExecutor.generate:generateText[1] => editorial.styleReview`
`packages/server/src/infrastructure/model-execution/invocation/ai-sdk-structured-request-executor.ts#AiSdkStructuredRequestExecutor.generate:generateText[1] => editorial.translationWithProfile`
<!-- model-call-fixtures:end -->

## Shared request behavior

`packages/server/src/infrastructure/model-execution/providers/ai-sdk-provider.ts` is the common Vercel AI SDK options builder. The lockfile resolves `ai@7.0.58`, `@ai-sdk/openai@4.0.36`, `@ai-sdk/anthropic@4.0.49`, `@ai-sdk/google@4.0.64`, and `@ai-sdk/xai@4.0.54`. It passes the selected model, caller `AbortSignal`, disabled SDK telemetry, optional provider options, local diagnostics, and the resolved provider-neutral model execution policy. The persisted policy has global defaults and optional per-connection overrides; model execution resolves it from the connection that supplied the selected model. Legacy settings receive the defaults of 30 seconds before the first token, 30 seconds between stream chunks, one additional retry, and a maximum five-second Retry-After delay. Either stream timeout can be disabled. Retry counts are additional attempts after the original, so zero makes exactly one attempt. Per-connection fields inherit global values until explicitly overridden or reset.

All callers set AI SDK `maxRetries` to zero. The application recovery owner applies the selected policy's retry count, bounded Retry-After delay, internal jitter and replay-safety checks. It stops retrying after stream output, on unknown or ambiguous effects, on cancellation, and when the absolute caller deadline expires. Streaming calls use AI SDK first-chunk and chunk timeouts for the configured first-token and stream-inactivity limits; non-streaming `generateText` calls map the first-token limit to a total per-call timeout because they expose output only when generation completes. `null` omits the corresponding limit.

Assistant requests use a separate configurable absolute request deadline, which can be unlimited. Standalone Editorial streams use the same persisted `assistantRequestTimeoutMinutes` setting at both HTTP and Electron IPC boundaries. Each deadline spans provider attempts, backoff, output streaming and the operation's final validation or required verification, while connection cancellation remains active. Assistant deadlines also span tool steps and Assistant intent or replacement verification. These outer deadlines are distinct from global or per-connection provider-call limits, which bound each attempt. Article alternatives, generated titles, Revision descriptions and other supporting calls retain the caller signals or fixed deadlines listed below. Temperature and output-token limits are omitted and remain provider/model defaults. Provider transport behavior can add provider-specific limits; review the lock-resolved provider implementation when changing dependencies.

OpenAI editorial calls pass the configured response-storage choice, optional scoped continuation ID, and reasoning effort. Supporting calls set OpenAI response storage to false and may carry reasoning effort. Other providers receive no OpenAI options. Assistant routing uses `ToolLoopAgent`, a six-step stop condition, and dynamically prepared active tools.

Timeouts and cancellation are caller-owned. Assistant streams use the configurable absolute Assistant request deadline and connection cancellation. Standalone Editorial streams use the absolute `assistantRequestTimeoutMinutes` deadline at HTTP and Electron IPC boundaries in addition to connection cancellation. Article alternatives use a 30-second signal; generated Article titles and Revision descriptions use 15-second signals. Proposal summaries inherit caller/connection cancellation without a fixed timeout. Fact Check stages inherit the outer Assistant or standalone Editorial request deadline and cancellation; stage timing remains diagnostic only.

## Production call families

| Family | Owner and entry point | Context and tools | Validation | Deadline / cancellation |
| --- | --- | --- | --- | --- |
| Assistant routing | Assistant; `infrastructure/assistant/ai-sdk-assistant-executor.ts` and `ai-sdk-assistant.ts` | Conversation history, request, locale, available Skills, resolved instructions, optional Article/selection context. `ToolLoopAgent` exposes active capability tools, `load_skill`, and `read_selection` when applicable; step settings may force a capability. Uses `getEditorialProviderOptions`; OpenAI storage/continuation/reasoning options are provider-specific. | Zod input schema per capability; tool execution and authorization stay in application code; accepted finish reason, nonempty completion, and six-step bound. | Configurable absolute Assistant request deadline across steps and retries, plus request/response disconnect cancellation. |
| Assistant conversation | Assistant; `infrastructure/assistant/ai-sdk-assistant-agent.ts` through `infrastructure/model-execution/ai-sdk-model-stream-executor.ts` | System instructions, last 12 turns, optional bounded Article or selected passage and read-only neighboring context. No tools. Uses `prepareModelRequest` and shared `getEditorialProviderOptions`. | Accepted finish reason and nonempty streamed text. | Configurable absolute Assistant request deadline across retries, plus request/response disconnect cancellation. |
| Editorial proposal | Editorial; `application/editorial/workflow-prompt.ts` via `infrastructure/editorial/engines/ai-sdk-editorial-engine.ts#streamProposal` | Resolved Skill, Article or selection, title when relevant, Author guidance, optional character limit and neighboring context. Selection policy is appended after Skill guidance. No tools. Uses `getEditorialProviderOptions`. | Accepted finish reason and nonempty streamed text; Article scope and proposal policy are checked in application code. | Absolute `assistantRequestTimeoutMinutes` deadline across attempts, backoff and stream, plus HTTP request or Electron IPC cancellation. |
| Style review | Editorial; `infrastructure/editorial/engines/ai-sdk-editorial-engine.ts#streamStyleReview` | Bounded Article, required style profile, Article rules, Author guidance and Skill instructions. No tools. Uses `getEditorialProviderOptions`. | `styleReviewSchema`, accepted finish reason, and trait IDs mapped against supplied profile and rules. | Absolute `assistantRequestTimeoutMinutes` deadline across attempts, backoff and validation, plus HTTP request or Electron IPC cancellation. |
| Translation | Editorial; `infrastructure/editorial/engines/ai-sdk-editorial-engine.ts#streamTranslation` | Bounded Article and title, target language, optional profile, Skill and Author guidance. Protected spans are represented in the request and restored after generation. No tools. Uses `getEditorialProviderOptions`. | `translationSchema(targetLanguage)`, accepted finish reason, exact target-language match, and protected-span restoration. | Absolute `assistantRequestTimeoutMinutes` deadline across attempts, backoff and protected-span validation, plus HTTP request or Electron IPC cancellation. |
| Intent verification | Assistant; `infrastructure/assistant/ai-sdk-assistant-action-intent-verifier.ts` through `infrastructure/model-execution/invocation/ai-sdk-structured-model-executor.ts` | Action verification includes current message, reference history, proposed action and arguments. Capability verification receives current message, reference history and capability ID; independently derives allowed arguments without proposed values or current source data. Replacement verification includes message, source, replacement and target as data. No tools. Uses `getSupportingTextProviderOptions`. | Accepted finish and `authorized === true`; capability arguments also match locally, with language alias normalization. Opaque resource IDs pass local Article/Revision checks. False, invalid or mismatched output stops dependent execution. | Inherits the absolute Assistant request deadline and cancellation signal. |
| Alternative suggestions | Editorial metadata; `infrastructure/editorial/adapters/article-title-generator.ts` | Title, opening paragraph, or discussion prompt; Article language and text, optional profile guidance and Author instructions. No tools. Uses `getSupportingTextProviderOptions`. | Three typed suggestions, accepted finish reason, and per-type character limits. | Article operation's 30-second signal. |
| Generated title | Editorial metadata; `infrastructure/editorial/adapters/article-title-generator.ts` | Article language and up to 12,000 code points of text. No tools. Uses `getSupportingTextProviderOptions`. | `{ title, confident }`, accepted finish, confidence and nonempty title. | Background title generation's 15-second signal and Revision-cancellation signal. |
| Revision description | Editorial metadata; `infrastructure/editorial/adapters/ai-sdk-revision-description-generator-adapter.ts` | Interface locale and changed sentence context from before/after text, each bounded to 12,000 characters. No tools. Uses `getSupportingTextProviderOptions`. | Accepted finish, punctuation and whitespace cleanup, nonempty result, 120-character cap. | Background description's 15-second signal. |
| Proposal summaries | Editorial metadata; `infrastructure/editorial/adapters/ai-sdk-proposal-summary-generator-adapter.ts` | Interface locale and each change's original/proposed lines, bounded to 6,000 characters per side. Empty change lists skip the call. No tools. Uses `getSupportingTextProviderOptions`. | Structured summaries with bounded text; returned change IDs are filtered to the requested IDs. | Caller/connection cancellation; no additional fixed timeout. |
| Fact Check claim extraction | Editorial Fact Check; `infrastructure/editorial/adapters/openai-fact-check-provider.ts` or `sourced-fact-check-provider.ts` | Article text, Fact Check Skill instructions and previously checked claims. No tools. OpenAI uses configured Responses storage/reasoning options; sourced providers use shared options. | Claim schema and a maximum of 12 new claims plus carried-forward findings; accepted finish reason. | Inherits the absolute Assistant deadline or standalone Editorial deadline and cancellation; stage timing is diagnostic only. |
| Fact Check research | Editorial Fact Check; `infrastructure/editorial/engines/create-editorial-engine.ts`, `infrastructure/editorial/adapters/native-fact-check-research.ts`, and `openai-fact-check-provider.ts` | One claim at a time with Fact Check instructions. Uses the configured provider's web-search tool: OpenAI Responses, Anthropic, Google, or xAI. OpenAI requires `web_search` and requests high search context; Anthropic caps uses at three. This existing operation performs provider network search. | Accepted finish reason; research text and provider sources are passed to evidence evaluation. | Inherits the absolute Assistant deadline or standalone Editorial deadline and cancellation; stage timing is diagnostic only. |
| Fact Check evidence evaluation | Editorial Fact Check; `infrastructure/editorial/adapters/openai-fact-check-provider.ts` or `sourced-fact-check-provider.ts` | Research evidence and instructions requiring source URLs to come from that evidence. No tools. OpenAI uses configured Responses storage/reasoning options; sourced providers use shared options. | Finding schema, accepted finish reason, evidence URL/source checks, and valid source URLs. | Inherits the absolute Assistant deadline or standalone Editorial deadline and cancellation; stage timing is diagnostic only. |
| Fact Check claim matching | Editorial Fact Check; `infrastructure/editorial/adapters/fact-claim-matcher.ts` | Current claims and candidate prior findings with fact IDs. No tools; uses shared generation options. | Structured index/ID pairs, then candidate ID, index, uniqueness and material-anchor checks in workflow code. | Inherits the absolute Assistant deadline or standalone Editorial deadline and cancellation; stage timing is diagnostic only. |

The call inventory covers production calls under `packages/server/src`; repository release-note and test-change generation scripts are development tooling and are outside this product-call baseline.

## Fixture policy

Fixtures use only fixed synthetic content. They cover routing after a conflicting Skill is loaded, the production capability tool inventory and schemas, chat, selected and whole-Article flow revisions, talking points, narrative drafting, generic replacements, style review, translation with and without a profile, intent checks, title/opening/discussion alternatives, generated titles, revision descriptions, proposal summaries, and Fact Check extraction, research, evaluation, and matching. Sourced-provider Fact Check research uses the actual Anthropic, Google, and xAI search-tool builders with `MockLanguageModelV3`; this builds SDK requests locally and makes no provider or web request. Capture actual production-built requests; do not hand-assemble expected prompts from source fragments. Preserve message roles, text, ordering, response schemas, provider tools, and active tool contracts exactly. Keep credentials, private Article text, databases, raw provider errors, and paid model calls out of fixtures and test output.

Four built-in proposal Skills are resolved through the production `builtInSkillSource`: flow and clarity, narrative draft, talking points, and concise rewrite. Their calls use synthetic Article content. The first two resolve through the operation-to-Skill mapping; the latter two use their built-in Skill IDs.

An intentional prompt or tool change requires an explicit fixture diff review. The comparison is order-sensitive; the section-order regression test submits reversed synthetic Skill sections through the production Editorial engine and compares its captured request with the reviewed fixture. A separate test asserts the editorial selection policy follows conflicting Skill text.
