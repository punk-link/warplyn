import { APICallError } from "ai";


interface ApiFailureOptions {
    statusCode: number;
    message?: string;
    responseHeaders?: Record<string, string>;
    isRetryable?: boolean;
}


export function createApiFailure(options: ApiFailureOptions): APICallError {
    const failure = new APICallError(
        {
            message: options.message ?? "Synthetic provider failure",
            url: "https://provider.invalid/v1/responses",
            requestBodyValues: {},
            statusCode: options.statusCode,
            responseHeaders: options.responseHeaders,
            isRetryable: options.isRetryable,
        }
    );

    return failure;
}
