

export const settingsModelsMessages = {
    "settings.modelExecutionPolicy.title": "Model execution",
    "settings.modelExecutionPolicy.description": "First-token and stream-inactivity limits apply to each model call. Off disables that " +
        "limit for slower local models. The Assistant request time limit in AI assistant Settings " +
        "still caps the whole request, including retries. Retry count means extra attempts after " +
        "the first; only safe calls can retry, and extra attempts can incur provider charges. A " +
        "provider Retry-After delay above the maximum stops that retry. Each connection inherits " +
        "the defaults until you override a field; choose Inherit default to reset it.",
    "settings.modelExecutionPolicy.connections": "Connection overrides",
    "settings.modelExecutionPolicy.connectionsHint": "Choose values for a connection only when its model needs different limits. Inherit " +
        "default resets an individual field.",
    "settings.modelExecutionPolicy.firstTokenTimeoutMs": "First-token timeout",
    "settings.modelExecutionPolicy.firstTokenTimeoutMsHint": "Maximum seconds to wait for the first model output on a call. Off disables this per-call limit.",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMs": "Stream inactivity timeout",
    "settings.modelExecutionPolicy.streamInactivityTimeoutMsHint": "Maximum quiet time between stream updates, in seconds. Off allows a slower model to " +
        "pause while generating.",
    "settings.modelExecutionPolicy.maxRetries": "Maximum retries",
    "settings.modelExecutionPolicy.maxRetriesHint": "Additional attempts after the original call, from 0 to 5. Recovery retries only eligible " +
        "calls before output or effects; additional calls can incur provider charges.",
    "settings.modelExecutionPolicy.maxRetryAfterMs": "Maximum Retry-After",
    "settings.modelExecutionPolicy.maxRetryAfterMsHint": "Longest provider Retry-After delay Warplyn will honor. A longer delay stops that retry. " +
        "Application backoff jitter remains internal.",
    "settings.modelExecutionPolicy.inherit": "Inherit default",
    "settings.modelExecutionPolicy.off": "Off",
    "settings.modelExecutionPolicy.seconds": "{count} s",
    "settings.modelExecutionPolicy.retryCount": "{count}",
    "settings.appModel": "App model",
    "settings.appModelHint": "Used for Warplyn features such as summaries and titles. If unset, Warplyn uses the default model.",
    "settings.useDefaultModel": "Use default model",
} satisfies Record<string, string>;

