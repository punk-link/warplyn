import type { AuthorSkillIntentAuthorizer } from "./ports/author-skill-intent-authorizer.js";


export function createAuthorSkillIntentAuthorizer(
    resolve: () => { verify: AuthorSkillIntentAuthorizer } | undefined,
): AuthorSkillIntentAuthorizer {
    return async (message, action, input, signal) => {
        const verifier = resolve();
        return verifier ? verifier.verify(message, action, input, signal) : false;
    };
}
