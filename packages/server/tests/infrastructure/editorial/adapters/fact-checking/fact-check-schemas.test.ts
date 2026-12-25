import assert from "node:assert/strict";
import test from "node:test";
import { zodSchema } from "ai";

import { findingSchema } from "../../../../../src/infrastructure/editorial/adapters/fact-checking/fact-check-schemas.js";


test(
    "Fact Check schema omits unsupported URI format while validating URLs locally",
    async () => {
        const schema = await zodSchema(findingSchema).jsonSchema;
        const formatUriPattern = /"format":"uri"/;
        assert.doesNotMatch(JSON.stringify(schema), formatUriPattern);

        const source = findingSchema.shape.sources.element;
        const citation = { url: "https://example.com/evidence", title: "Source", excerpt: null, quality: "primary", publishedAt: null };
        assert.equal(source.safeParse(citation).success, true);
        assert.equal(source.safeParse({ ...citation, url: "not a URL" }).success, false);
    }
);
