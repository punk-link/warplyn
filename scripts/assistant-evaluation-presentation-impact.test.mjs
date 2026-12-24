import assert from "node:assert/strict";
import test from "node:test";
import { isPresentationOnlySettingsChange } from "./assistant-evaluation-presentation-impact.mjs";
import { classifyAssistantImpact } from "./assistant-evaluation-impact.mjs";


// Product scenarios: application.assistant-evaluation-release-evidence
const sharedPath = "packages/shared/src/settings/settings.ts";
const serverPath = "packages/server/src/application/settings/application-settings-normalizers.ts";
const beforeShared = "export interface GeneralSettings { assistantSendMode: string; }\n" +
    'export const defaultGeneralSettings: GeneralSettings = { assistantSendMode: "enter" };';
const afterShared = "export interface GeneralSettings { assistantSendMode: string; showProposalDiffStripes: boolean; }\n" +
    'export const defaultGeneralSettings: GeneralSettings = { assistantSendMode: "enter", showProposalDiffStripes: false };';
const beforeServer = "function hasInvalidGeneralPreferences(candidate: any) { return candidate.invalid || candidate.other; }\n" +
    "export function prepareGeneralSettings(candidate: any) { return { other: true }; }";
const afterServer = "function hasInvalidGeneralPreferences(candidate: any) { return candidate.invalid || " +
    '(candidate.showProposalDiffStripes !== undefined && typeof candidate.showProposalDiffStripes !== "boolean") || candidate.other; }\n' +
    "export function prepareGeneralSettings(candidate: any) { return { other: true, " +
    'showProposalDiffStripes: typeof candidate.showProposalDiffStripes === "boolean" ? candidate.showProposalDiffStripes : false }; }';


function classify(path, before, after) {
    return isPresentationOnlySettingsChange(path, { before: () => before, after: () => after });
}


test(
    "the diff-stripe preference is presentation-only in its contract, default, validation and normalization",
    () => {
        assert.equal(classify(sharedPath, beforeShared, afterShared), true);
        assert.equal(classify(serverPath, beforeServer, afterServer), true);
        assert.equal(classify(serverPath, beforeServer, afterServer.replaceAll(" || ", "\n ||\n ")), true);
        const impact = classifyAssistantImpact([sharedPath, serverPath], [], true, [sharedPath, serverPath]);
        assert.equal(impact.live, false);
        assert.equal(impact.uncertain, false);
        assert.equal(impact.checks.browser, true);
        assert.equal(impact.checks.desktop, true);
    }
);


test(
    "mixed Assistant settings changes, executable initializers and unfamiliar Settings edits remain uncertain",
    () => {
        assert.equal(classify(sharedPath, beforeShared, afterShared.replace('"enter"', '"mod-enter"')), false);
        assert.equal(
            classify(
                sharedPath,
                beforeShared.replace('"enter"', "`prefix${1} tail value`"),
                afterShared.replace('"enter"', "`prefix${1} tail  value`")
            ),
            false
        );
        assert.equal(classify(serverPath, beforeServer, afterServer.replace("other: true", "other: false")), false);
        assert.equal(classify(serverPath, beforeServer, afterServer.replace(": false };", ": changeAssistantPolicy() };")), false);
        assert.equal(classify(sharedPath, beforeShared, afterShared.replace("showProposalDiffStripes: false", "showProposalDiffStripes: callModel()")), false);
        assert.equal(classify("packages/shared/src/other.ts", beforeShared, afterShared), false);
        assert.equal(classify(serverPath, beforeServer, afterServer.replaceAll("prepareGeneralSettings", "prepareAssistantContext")), false);
        assert.equal(classify(sharedPath, beforeShared, "invalid source {"), false);
        assert.equal(classifyAssistantImpact([sharedPath]).uncertain, true);
    }
);
