import { HTTP_METHOD } from "@skladno/shared";


export function sendJson(
    url: string,
    input: unknown,
    method: typeof HTTP_METHOD.POST | typeof HTTP_METHOD.PUT | typeof HTTP_METHOD.PATCH = HTTP_METHOD.POST,
) {
    return fetch(
        url,
        {
            method,
            headers: { "content-type": "application/json" },
            body: JSON.stringify(input),
        }
    );
}
