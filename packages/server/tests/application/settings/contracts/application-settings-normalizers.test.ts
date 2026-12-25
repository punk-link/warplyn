import assert from "node:assert/strict";
import test from "node:test";
import {
    prepareEnvironmentVariableName,
    prepareGeneralSettings,
    prepareKeyBindingOverrides,
} from "../../../../src/application/settings/contracts/application-settings-normalizers.js";
import { unwrapApplicationResult } from "../../../../src/application/errors/unwrap-application-result.js";


test(
    "normalization handles default animation preference",
    () => {
        assert.equal(unwrapApplicationResult(prepareGeneralSettings({})).animationsEnabled, true);
    }
);


test(
    "normalization handles explicit animation preference",
    () => {
        assert.equal(unwrapApplicationResult(prepareGeneralSettings({ animationsEnabled: false })).animationsEnabled, false);
    }
);


test(
    "normalization handles invalid animation writes",
    () => {
        assert.equal(prepareGeneralSettings({ animationsEnabled: "off" }).ok, false);
    }
);


test(
    "normalization handles tolerant animation reads",
    () => {
        assert.equal(unwrapApplicationResult(prepareGeneralSettings({ animationsEnabled: "off" }, false)).animationsEnabled, true);
    }
);


test(
    "normalization handles invalid credential environment names",
    () => {
        assert.equal(prepareEnvironmentVariableName("not-valid").ok, false);
    }
);


test(
    "normalization handles unknown theme writes",
    () => {
        assert.equal(prepareGeneralSettings({ theme: "unknown" }).ok, false);
    }
);


test(
    "normalization handles tolerant theme reads",
    () => {
        assert.equal(prepareGeneralSettings({ theme: "unknown" }, false).ok, true);
    }
);


test(
    "normalization handles unknown key binding commands",
    () => {
        assert.equal(prepareKeyBindingOverrides({ unsupported: "Ctrl+X" }).ok, false);
    }
);
