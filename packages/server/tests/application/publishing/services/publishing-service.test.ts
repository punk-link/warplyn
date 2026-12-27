import assert from "node:assert/strict";
import test from "node:test";
import { APPLICATION_ERROR } from "@skladno/shared";
import { ApplicationServiceError } from "../../../../src/application/errors/application-service-error.js";
import { PublishingService } from "../../../../src/application/publishing/services/publishing-service.js";


test(
    "invalid Publishing profiles are rejected before any settings write",
    () => {
        const records = new Map<string, unknown>();
        const service = new PublishingService(
            {
                getSetting: () => undefined,
                saveSetting: (key, value) => {
                    records.set(key, value);
                    return { key, value, updatedAt: "now" };
                }
            }
        );
        assert.throws(
            () => service.setSettings({ defaultProfileId: "invalid", customProfiles: [] }),
            (error: unknown) => error instanceof ApplicationServiceError && error.code === APPLICATION_ERROR.UNSUPPORTED_PUBLISHING_PROFILE
        );
        assert.equal(records.size, 0);
    }
);
