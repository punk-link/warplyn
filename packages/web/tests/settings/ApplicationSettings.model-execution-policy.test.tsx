import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { IntlProvider } from "react-intl";
import { afterEach, expect, it, vi } from "vitest";

import { defaultModelExecutionPolicySettings, type ModelExecutionPolicySettings } from "@skladno/shared";
import type { EditorialWorkspaceClient } from "../../src/application/client.js";
import { messages } from "../../src/i18n/messages.js";
import { getMessage } from "../i18n/test-message.js";
import { NotificationProvider } from "../../src/notifications/NotificationProvider.js";
import { ApplicationSettings } from "../../src/settings/ApplicationSettings.js";
import { resetApplicationSettingsTestEnvironment, settingsSnapshot } from "./ApplicationSettings.test-utils.js";


afterEach(resetApplicationSettingsTestEnvironment);


// Product scenario: settings.model-execution-policy
it(
    "shows defaults and connection overrides, then resets an override to inherit",
    async () => {
        const user = userEvent.setup();
        const modelExecutionPolicy: ModelExecutionPolicySettings = {
            ...defaultModelExecutionPolicySettings,
            connectionOverrides: { "local-model": { firstTokenTimeoutMs: null, maxRetries: 0 } },
        };
        const connection = {
            id: "local-model",
            provider: "opencode" as const,
            label: "Local model",
            credentialSource: { kind: "environment-variable" as const, environmentVariableName: "LOCAL_MODEL_KEY" },
            status: "connected" as const,
        };
        const updateModelExecutionPolicy = vi.fn(async (next: ModelExecutionPolicySettings) => next);
        const client = {
            listAssistantSkills: vi.fn().mockResolvedValue([]),
            getApplicationSettings: vi.fn().mockResolvedValue(
                {
                    ...settingsSnapshot(),
                    connections: [connection],
                    modelExecutionPolicy,
                }
            ),
            getPublishingSettings: vi.fn().mockResolvedValue({ defaultProfileId: "default", customProfiles: [] }),
            updateModelExecutionPolicy,
            refreshAiModels: vi.fn().mockResolvedValue([]),
        } as unknown as EditorialWorkspaceClient;

        render(
            <IntlProvider locale="en" messages={messages}>
                <NotificationProvider><ApplicationSettings client={client} back={vi.fn()} initialSection="providers" /></NotificationProvider>
            </IntlProvider>
        );

        const firstTokenControls = await screen.findAllByRole(
            "combobox",
            {
                name: getMessage("settings.modelExecutionPolicy.firstTokenTimeoutMs"),
            }
        );
        expect(firstTokenControls).toHaveLength(2);
        expect((firstTokenControls[0] as HTMLSelectElement).value).toBe("30000");
        expect((firstTokenControls[1] as HTMLSelectElement).value).toBe("off");
        expect(
            (await screen.findAllByRole("combobox", { name: getMessage("settings.modelExecutionPolicy.maxRetries") })).map(
                (select) =>
                    (select as HTMLSelectElement).value
            )
        ).toEqual(["1", "0"]);
        const retrySafetyCopy = /only safe calls can retry/i;
        expect(screen.getByText(retrySafetyCopy)).toBeTruthy();

        await user.selectOptions(firstTokenControls[1]!, "inherit");
        await waitFor(
            () => expect(updateModelExecutionPolicy).toHaveBeenLastCalledWith(
                {
                    ...modelExecutionPolicy,
                    connectionOverrides: { "local-model": { maxRetries: 0 } },
                }
            )
        );

        const retryControls = screen.getAllByRole("combobox", { name: getMessage("settings.modelExecutionPolicy.maxRetries") });
        await user.selectOptions(retryControls[0]!, "0");
        await waitFor(
            () => expect(updateModelExecutionPolicy).toHaveBeenLastCalledWith(
                {
                    ...modelExecutionPolicy,
                    defaults: { ...modelExecutionPolicy.defaults, maxRetries: 0 },
                    connectionOverrides: { "local-model": { maxRetries: 0 } },
                }
            )
        );
    }
);
