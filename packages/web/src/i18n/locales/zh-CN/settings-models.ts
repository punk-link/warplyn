import type { MessageId } from "../../messages.js";


export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "模型执行",
    "settings.modelExecutionPolicy.description": "首个令牌和流静默时限适用于每次模型调用。关闭对应限制可让较慢的本地模型继续生成。AI 设置中的 Assistant " +
        "请求时限仍会限制整个请求，包括重试。重试次数是首次调用后的额外尝试次数；仅安全调用会重试，额外调用可能产生提供商费用。提供商 Retry-After " +
        "超过上限时会停止该次重试。每个连接会继承默认值，直到你覆盖字段；选择继承默认值可重置单个字段。",
    "settings.modelExecutionPolicy.connections": "连接覆盖",
    "settings.modelExecutionPolicy.connectionsHint": "仅在连接中的模型需要不同限制时更改。继承默认值会重置单个字段。",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "首个令牌超时",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "等待模型输出第一个令牌所允许的最长秒数。关闭可停用单次调用限制。",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "流静默超时",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "流更新之间允许的最长静默秒数。关闭可允许较慢的本地模型暂停生成。",
    "settings.modelExecutionPolicy.maxRetries": "最大重试次数",
    "settings.modelExecutionPolicy.maxRetriesHint": "首次调用后可再尝试 0 到 5 次。仅在输出或副作用发生前安全的调用会重试；额外调用可能产生费用。",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Retry-After 最长等待",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Warplyn 接受的提供商 Retry-After 最长时间。超过此时间会停止重试。应用内部的随机退避时间仍由程序控制。",
    "settings.modelExecutionPolicy.inherit": "继承默认值",
    "settings.modelExecutionPolicy.off": "关闭",
    "settings.modelExecutionPolicy.seconds": "{count} 秒",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "应用模型",
    "settings.appModelHint": "用于摘要和标题等Warplyn功能。未设置时使用默认模型。",
    "settings.useDefaultModel": "使用默认模型",
} satisfies Partial<Record<MessageId, string>>;

